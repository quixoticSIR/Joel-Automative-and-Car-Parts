namespace CarParts.Domain.Entities;

public class QuoteItem
{
    public int Id { get; set; }
    public int QuoteId { get; set; }
    public string ItemType { get; set; } = string.Empty;
    public int? PartId { get; set; }
    public int? CarInventoryId { get; set; }
    public string Description { get; set; } = string.Empty;
    public string? Details { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal Discount { get; set; }
    public decimal TotalPrice { get; set; }

    public Quote Quote { get; set; } = null!;
}
