using CarParts.Application.Data;
using CarParts.Application.DTOs;
using CarParts.Application.Services;
using CarParts.Domain.Constants;
using CarParts.Domain.Entities;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

await using var connection = new SqliteConnection("Data Source=:memory:");
await connection.OpenAsync();
var options = new DbContextOptionsBuilder<AppDbContext>().UseSqlite(connection).Options;
await using var db = new AppDbContext(options);
await db.Database.EnsureCreatedAsync();
var user = new User { Username = "cashier", Role = UserRoles.Sales };
var part = new Part
{
    Name = "Alternator", PartNumber = "QA-1", Category = new Category { Name = "Electrical" },
    Location = new Location { Name = "Shelf" }, Quantity = 1, SellingPrice = 100.10m,
    Status = PartStatuses.Available
};
db.AddRange(user, part);
await db.SaveChangesAsync();

var sales = new SalesService(db);
var item = new SaleItemRequest(part.Id, 1, 100.10m, 0);
var cart = new CreateSaleRequest(null, 0, PaymentMethods.Cash, [item]);
var key = Guid.NewGuid();
await Reject(() => sales.CheckoutAsync(cart with { Discount = 200 }, user.Id, key));
db.ChangeTracker.Clear();
Check(await db.Sales.CountAsync() == 0 && (await db.Parts.SingleAsync()).Quantity == 1, "Rollback");
var receipt = await sales.CheckoutAsync(cart, user.Id, key);
Check(receipt.TaxAmount == 15.02m && receipt.AmountPaid == 115.12m && receipt.Status == InvoiceStatuses.Paid, "Paid receipt");
db.ChangeTracker.Clear();
var replay = await sales.CheckoutAsync(cart, user.Id, key);
Check(replay.Id == receipt.Id && await db.Payments.CountAsync() == 1 && await db.StockMovements.CountAsync() == 1, "Retry");
await Reject(() => sales.RecordPaymentAsync(new(receipt.Id, 1, PaymentMethods.Cash, null), user.Id));
var returned = new CreateReturnRequest(receipt.Items.Single().Id, "Test return", receipt.AmountPaid, null, false);
await sales.ProcessReturnAsync(returned, user.Id);
await Reject(() => sales.ProcessReturnAsync(returned, user.Id));
await Reject(() => sales.CancelSaleAsync(receipt.SaleId, user.Id));
db.ChangeTracker.Clear();
Check((await db.Parts.SingleAsync()).Quantity == 1, "Restock once");

var unpaid = await sales.CreateSaleAsync(cart, user.Id);
var invoiceId = unpaid.InvoiceId!.Value;
await sales.RecordPaymentAsync(new(invoiceId, 60, PaymentMethods.Card, null), user.Id);
Check((await sales.GetInvoiceAsync(invoiceId))!.Status == InvoiceStatuses.PartiallyPaid, "Partial payment");
await sales.RecordPaymentAsync(new(invoiceId, 55.12m, PaymentMethods.Cash, null), user.Id);
Check((await sales.GetInvoiceAsync(invoiceId))!.Status == InvoiceStatuses.Paid, "Final payment");
Console.WriteLine("Checkout, retry, payment and return checks passed.");

static void Check(bool passed, string name)
{
    if (!passed) throw new Exception($"{name} failed.");
}

static async Task Reject(Func<Task> action)
{
    try { await action(); }
    catch (InvalidOperationException) { return; }
    throw new Exception("Expected the operation to be rejected.");
}
