using CarParts.Application.DTOs;
using CarParts.Domain.Constants;
using CarParts.Domain.Entities;
using CarParts.Application.Data;
using Microsoft.EntityFrameworkCore;

namespace CarParts.Application.Services;

public class SalesService(AppDbContext context)
{
    private const decimal VatRate = 0.15m;

    public async Task<List<SaleDto>> GetSalesAsync(string? search = null)
    {
        var query = context.Sales
            .Include(s => s.Customer)
            .Include(s => s.User)
            .Include(s => s.Items).ThenInclude(i => i.Part)
            .Include(s => s.Invoice)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.ToLower();
            query = query.Where(s =>
                s.SaleNumber.ToLower().Contains(term) ||
                (s.Invoice != null && s.Invoice.InvoiceNumber.ToLower().Contains(term)) ||
                (s.Customer != null && (s.Customer.FirstName.ToLower().Contains(term) || s.Customer.LastName.ToLower().Contains(term))));
        }

        var sales = await query.OrderByDescending(s => s.SaleDate).Take(100).ToListAsync();
        return sales.Select(MapSale).ToList();
    }

    public async Task<SaleDto?> GetSaleAsync(int id)
    {
        var sale = await context.Sales
            .Include(s => s.Customer)
            .Include(s => s.User)
            .Include(s => s.Items).ThenInclude(i => i.Part)
            .Include(s => s.Invoice)
            .FirstOrDefaultAsync(s => s.Id == id);
        return sale is null ? null : MapSale(sale);
    }

    public async Task<SaleDto> CreateSaleAsync(CreateSaleRequest request, int userId)
    {
        await using var transaction = await context.Database.BeginTransactionAsync();
        var invoice = await CreateInvoiceForSaleAsync(request, userId);
        var sale = (await GetSaleAsync(invoice.SaleId))!;
        await transaction.CommitAsync();
        return sale;
    }

    public async Task<InvoiceDto> CheckoutAsync(CreateSaleRequest request, int userId, Guid attemptId)
    {
        if (attemptId == Guid.Empty)
            throw new InvalidOperationException("A checkout reference is required.");

        await using var transaction = await context.Database.BeginTransactionAsync();
        var reference = $"POS-{attemptId:N}";
        var previous = await context.Payments
            .Where(p => p.Reference == reference && p.ReceivedBy == userId)
            .Select(p => (int?)p.InvoiceId).FirstOrDefaultAsync();
        if (previous.HasValue)
            return (await GetInvoiceAsync(previous.Value))!;

        var invoice = await CreateInvoiceForSaleAsync(request, userId, useCataloguePrice: true);
        invoice.Status = InvoiceStatuses.Paid;
        context.Payments.Add(new Payment
        {
            InvoiceId = invoice.Id, Amount = invoice.TotalAmount, PaymentMethod = request.PaymentMethod,
            ReceivedBy = userId, Reference = reference, Status = PaymentStatuses.Completed
        });
        await context.SaveChangesAsync();
        var receipt = (await GetInvoiceAsync(invoice.Id))!;
        await transaction.CommitAsync();
        return receipt;
    }

    private async Task<Invoice> CreateInvoiceForSaleAsync(CreateSaleRequest request, int userId, bool useCataloguePrice = false)
    {
        if (request.Items.Count == 0)
            throw new InvalidOperationException("Sale must contain at least one item.");

        if (request.CustomerId.HasValue && !await context.Customers.AnyAsync(c => c.Id == request.CustomerId))
            throw new InvalidOperationException("Customer not found.");
        if (request.PaymentMethod is not (PaymentMethods.Cash or PaymentMethods.Card or PaymentMethods.Eft))
            throw new InvalidOperationException("Select a valid payment method.");

        var saleNumber = await GenerateSaleNumberAsync();
        var saleItems = new List<SaleItem>();
        decimal subTotal = 0;

        foreach (var item in request.Items)
        {
            var part = await context.Parts.FindAsync(item.PartId)
                ?? throw new InvalidOperationException($"Part {item.PartId} not found.");

            if (part.Status != PartStatuses.Available)
                throw new InvalidOperationException($"Part '{part.Name}' is not available for sale.");

            if (part.Quantity < item.Quantity)
                throw new InvalidOperationException($"Insufficient stock for part '{part.Name}'.");

            if (useCataloguePrice && item.UnitPrice.HasValue && item.UnitPrice != part.SellingPrice)
                throw new InvalidOperationException($"The price of '{part.Name}' changed. Remove it and add it again.");
            var unitPrice = item.UnitPrice ?? part.SellingPrice;
            if (item.Quantity <= 0 || unitPrice < 0 || decimal.Round(unitPrice, 2) != unitPrice ||
                item.Discount < 0 || decimal.Round(item.Discount, 2) != item.Discount || item.Discount > unitPrice * item.Quantity)
                throw new InvalidOperationException("Check the quantity, price and discount on each sale line.");
            var totalPrice = (unitPrice * item.Quantity) - item.Discount;
            subTotal += totalPrice;

            saleItems.Add(new SaleItem
            {
                PartId = item.PartId,
                Quantity = item.Quantity,
                UnitPrice = unitPrice,
                Discount = item.Discount,
                TotalPrice = totalPrice
            });

            part.Quantity -= item.Quantity;
            part.UpdatedAt = DateTime.UtcNow;

            if (part.Quantity <= 0)
            {
                part.Quantity = 0;
                part.Status = PartStatuses.Sold;
            }

            context.StockMovements.Add(new StockMovement
            {
                PartId = part.Id,
                MovementType = MovementTypes.Sale,
                Quantity = -item.Quantity,
                Reference = saleNumber,
                UserId = userId
            });
        }

        if (request.Discount < 0 || request.Discount > subTotal || decimal.Round(request.Discount, 2) != request.Discount)
            throw new InvalidOperationException("Sale discount must be between zero and the subtotal, in whole cents.");
        var totalAmount = subTotal - request.Discount;
        var sale = new Sale
        {
            SaleNumber = saleNumber,
            CustomerId = request.CustomerId,
            UserId = userId,
            SubTotal = subTotal,
            Discount = request.Discount,
            TotalAmount = totalAmount,
            PaymentMethod = request.PaymentMethod,
            Status = SaleStatuses.Completed,
            Items = saleItems
        };

        context.Sales.Add(sale);
        await context.SaveChangesAsync();

        var taxableAmount = totalAmount;
        var taxAmount = Math.Round(taxableAmount * VatRate, 2, MidpointRounding.AwayFromZero);
        var invoiceTotal = taxableAmount + taxAmount;

        var invoice = new Invoice
        {
            InvoiceNumber = await GenerateInvoiceNumberAsync(),
            SaleId = sale.Id,
            CustomerId = request.CustomerId,
            SubTotal = subTotal,
            Discount = request.Discount,
            TaxAmount = taxAmount,
            TotalAmount = invoiceTotal,
            Status = InvoiceStatuses.Unpaid,
            DueDate = DateTime.UtcNow.AddDays(30)
        };

        context.Invoices.Add(invoice);
        await context.SaveChangesAsync();
        return invoice;
    }

    public async Task<SaleDto?> CancelSaleAsync(int id, int userId)
    {
        await using var transaction = await context.Database.BeginTransactionAsync();
        var sale = await context.Sales
            .Include(s => s.Items)
            .Include(s => s.Invoice)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (sale is null || sale.Status == SaleStatuses.Cancelled)
            return null;

        if (await context.Returns.AnyAsync(r => r.SaleId == id && r.Status == ReturnStatuses.Approved))
            throw new InvalidOperationException("This sale already has a return and cannot be cancelled.");

        foreach (var item in sale.Items)
        {
            var part = await context.Parts.FindAsync(item.PartId);
            if (part is null) continue;

            part.Quantity += item.Quantity;
            part.Status = PartStatuses.Available;
            part.UpdatedAt = DateTime.UtcNow;

            context.StockMovements.Add(new StockMovement
            {
                PartId = part.Id,
                MovementType = MovementTypes.Adjustment,
                Quantity = item.Quantity,
                Reference = sale.SaleNumber,
                Reason = "Sale cancelled - stock restored",
                UserId = userId
            });
        }

        sale.Status = SaleStatuses.Cancelled;
        if (sale.Invoice is not null)
            sale.Invoice.Status = InvoiceStatuses.Cancelled;

        await context.SaveChangesAsync();
        await transaction.CommitAsync();
        return await GetSaleAsync(id);
    }

    public async Task<List<InvoiceDto>> GetInvoicesAsync(string? search = null)
    {
        var query = context.Invoices
            .Include(i => i.Customer)
            .Include(i => i.Sale).ThenInclude(s => s.Items).ThenInclude(si => si.Part)
            .Include(i => i.Payments)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.ToLower();
            query = query.Where(i =>
                i.InvoiceNumber.ToLower().Contains(term) ||
                i.Sale.SaleNumber.ToLower().Contains(term));
        }

        var invoices = await query.OrderByDescending(i => i.InvoiceDate).Take(100).ToListAsync();
        return invoices.Select(MapInvoice).ToList();
    }

    public async Task<InvoiceDto?> GetInvoiceAsync(int id)
    {
        var invoice = await context.Invoices
            .Include(i => i.Customer)
            .Include(i => i.Sale).ThenInclude(s => s.Items).ThenInclude(si => si.Part)
            .Include(i => i.Payments)
            .FirstOrDefaultAsync(i => i.Id == id);
        return invoice is null ? null : MapInvoice(invoice);
    }

    public async Task<PaymentDto> RecordPaymentAsync(CreatePaymentRequest request, int userId)
    {
        await using var transaction = await context.Database.BeginTransactionAsync();
        var invoice = await context.Invoices
            .Include(i => i.Payments)
            .FirstOrDefaultAsync(i => i.Id == request.InvoiceId)
            ?? throw new InvalidOperationException("Invoice not found.");

        if (invoice.Status == InvoiceStatuses.Cancelled)
            throw new InvalidOperationException("Cannot pay a cancelled invoice.");

        var paid = invoice.Payments.Where(p => p.Status == PaymentStatuses.Completed).Sum(p => p.Amount);
        if (request.Amount <= 0 || decimal.Round(request.Amount, 2) != request.Amount || request.Amount > invoice.TotalAmount - paid)
            throw new InvalidOperationException("Enter a positive payment within the outstanding balance.");
        if (request.Reference?.StartsWith("POS-", StringComparison.OrdinalIgnoreCase) == true)
            throw new InvalidOperationException("References starting with POS- are reserved for checkout.");

        var payment = new Payment
        {
            InvoiceId = request.InvoiceId,
            Amount = request.Amount,
            PaymentMethod = request.PaymentMethod,
            Reference = request.Reference,
            Status = PaymentStatuses.Completed,
            ReceivedBy = userId
        };

        context.Payments.Add(payment);

        var totalPaid = paid + request.Amount;
        invoice.Status = totalPaid >= invoice.TotalAmount
            ? InvoiceStatuses.Paid
            : totalPaid > 0 ? InvoiceStatuses.PartiallyPaid : InvoiceStatuses.Unpaid;

        await context.SaveChangesAsync();

        var user = await context.Users.FindAsync(userId);
        await transaction.CommitAsync();
        return new PaymentDto(payment.Id, payment.InvoiceId, invoice.InvoiceNumber, payment.Amount,
            payment.PaymentMethod, payment.PaymentDate, payment.Reference, payment.Status,
            user!.FirstName + " " + user.LastName);
    }

    public async Task<List<PaymentDto>> GetPaymentsAsync()
    {
        return await context.Payments
            .Include(p => p.Invoice)
            .Include(p => p.ReceivedByUser)
            .OrderByDescending(p => p.PaymentDate)
            .Take(100)
            .Select(p => new PaymentDto(p.Id, p.InvoiceId, p.Invoice.InvoiceNumber, p.Amount,
                p.PaymentMethod, p.PaymentDate, p.Reference, p.Status,
                p.ReceivedByUser.FirstName + " " + p.ReceivedByUser.LastName))
            .ToListAsync();
    }

    public async Task<ReturnDto> ProcessReturnAsync(CreateReturnRequest request, int userId)
    {
        await using var transaction = await context.Database.BeginTransactionAsync();
        var saleItem = await context.SaleItems
            .Include(si => si.Part)
            .Include(si => si.Sale).ThenInclude(s => s.Invoice)
            .FirstOrDefaultAsync(si => si.Id == request.SaleItemId)
            ?? throw new InvalidOperationException("Sale item not found.");

        if (saleItem.Sale.Status != SaleStatuses.Completed)
            throw new InvalidOperationException("Cannot return items from a non-completed sale.");

        if (await context.Returns.AnyAsync(r => r.SaleItemId == saleItem.Id && r.Status == ReturnStatuses.Approved))
            throw new InvalidOperationException("This sale line has already been returned.");
        if (request.RefundAmount < 0 || decimal.Round(request.RefundAmount, 2) != request.RefundAmount)
            throw new InvalidOperationException("Enter a non-negative refund in whole cents.");

        var invoice = saleItem.Sale.Invoice is null ? null : await GetInvoiceAsync(saleItem.Sale.Invoice.Id);
        if (invoice is null) throw new InvalidOperationException("Invoice not found.");
        var priorRefunds = await context.Returns.Where(r => r.SaleId == saleItem.SaleId && r.Status == ReturnStatuses.Approved)
            .Select(r => r.RefundAmount).ToListAsync();
        var lineLimit = invoice.SubTotal == 0 ? 0 :
            Math.Round(saleItem.TotalPrice * invoice.TotalAmount / invoice.SubTotal, 2, MidpointRounding.AwayFromZero);
        var remainingPaid = Math.Max(0, invoice.AmountPaid - priorRefunds.Sum());
        if (request.RefundAmount > Math.Min(lineLimit, remainingPaid))
            throw new InvalidOperationException("Refund exceeds the amount paid for this line or the remaining payment.");

        var part = saleItem.Part;
        if (!request.IsDamaged || part.Quantity == 0)
            part.Status = request.IsDamaged ? PartStatuses.Damaged : PartStatuses.Available;

        if (!request.IsDamaged)
        {
            part.Quantity += saleItem.Quantity;
        }

        context.StockMovements.Add(new StockMovement
        {
            PartId = part.Id,
            MovementType = MovementTypes.Return,
            Quantity = request.IsDamaged ? 0 : saleItem.Quantity,
            Reference = saleItem.Sale.SaleNumber,
            Reason = request.Reason,
            UserId = userId
        });

        part.UpdatedAt = DateTime.UtcNow;

        var returnRecord = new Return
        {
            SaleId = saleItem.SaleId,
            SaleItemId = saleItem.Id,
            Reason = request.Reason,
            RefundAmount = request.RefundAmount,
            Status = ReturnStatuses.Approved,
            Notes = request.Notes,
            ProcessedBy = userId
        };

        context.Returns.Add(returnRecord);
        await context.SaveChangesAsync();

        var user = await context.Users.FindAsync(userId);
        await transaction.CommitAsync();
        return new ReturnDto(returnRecord.Id, returnRecord.SaleId, saleItem.Sale.SaleNumber,
            returnRecord.SaleItemId, part.Name, returnRecord.Reason, returnRecord.ReturnDate,
            returnRecord.RefundAmount, returnRecord.Status, returnRecord.Notes,
            user!.FirstName + " " + user.LastName);
    }

    public async Task<List<ReturnDto>> GetReturnsAsync()
    {
        return await context.Returns
            .Include(r => r.Sale)
            .Include(r => r.SaleItem).ThenInclude(si => si.Part)
            .Include(r => r.ProcessedByUser)
            .OrderByDescending(r => r.ReturnDate)
            .Take(100)
            .Select(r => new ReturnDto(r.Id, r.SaleId, r.Sale.SaleNumber, r.SaleItemId,
                r.SaleItem.Part.Name, r.Reason, r.ReturnDate, r.RefundAmount, r.Status, r.Notes,
                r.ProcessedByUser.FirstName + " " + r.ProcessedByUser.LastName))
            .ToListAsync();
    }

    private async Task<string> GenerateSaleNumberAsync()
    {
        var count = await context.Sales.CountAsync() + 1;
        return $"SALE-{DateTime.UtcNow:yyyy}-{count:D4}";
    }

    private async Task<string> GenerateInvoiceNumberAsync()
    {
        var count = await context.Invoices.CountAsync() + 1;
        return $"INV-{DateTime.UtcNow:yyyy}-{count:D4}";
    }

    private static SaleDto MapSale(Sale s) => new(
        s.Id, s.SaleNumber, s.CustomerId,
        s.Customer is not null ? $"{s.Customer.FirstName} {s.Customer.LastName}" : null,
        $"{s.User.FirstName} {s.User.LastName}",
        s.SaleDate, s.SubTotal, s.Discount, s.TotalAmount, s.PaymentMethod, s.Status,
        s.Items.Select(i => new SaleItemDto(i.Id, i.PartId, i.Part.Name, i.Quantity, i.UnitPrice, i.Discount, i.TotalPrice)).ToList(),
        s.Invoice?.InvoiceNumber, s.Invoice?.Id);

    private static InvoiceDto MapInvoice(Invoice i)
    {
        var amountPaid = i.Payments.Where(p => p.Status == PaymentStatuses.Completed).Sum(p => p.Amount);
        return new InvoiceDto(i.Id, i.InvoiceNumber, i.SaleId, i.Sale.SaleNumber, i.CustomerId,
            i.Customer is not null ? $"{i.Customer.FirstName} {i.Customer.LastName}" : null,
            i.InvoiceDate, i.DueDate, i.SubTotal, i.Discount, i.TaxAmount, i.TotalAmount, i.Status, amountPaid,
            i.Sale.Items.Select(si => new SaleItemDto(si.Id, si.PartId, si.Part.Name, si.Quantity, si.UnitPrice, si.Discount, si.TotalPrice)).ToList(),
            i.Payments.Where(p => p.Status == PaymentStatuses.Completed).Select(p => p.PaymentMethod).Distinct().ToList());
    }
}
