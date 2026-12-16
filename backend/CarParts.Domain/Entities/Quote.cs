namespace CarParts.Domain.Entities;

public class Quote
{
    public int Id { get; set; }
    public string QuoteNumber { get; set; } = string.Empty;
    public int CustomerId { get; set; }
    public int CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public decimal SubTotal { get; set; }
    public decimal Discount { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = string.Empty;
    public int? ConvertedSaleId { get; set; }
    public DateTime? ConvertedAt { get; set; }

    public Customer Customer { get; set; } = null!;
    public User CreatedByUser { get; set; } = null!;
    public Sale? ConvertedSale { get; set; }
    public ICollection<QuoteItem> Items { get; set; } = [];
}
