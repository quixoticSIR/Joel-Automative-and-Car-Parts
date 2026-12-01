namespace CarParts.Domain.Entities;

public class Return
{
    public int Id { get; set; }
    public int SaleId { get; set; }
    public int SaleItemId { get; set; }
    public string Reason { get; set; } = string.Empty;
    public DateTime ReturnDate { get; set; } = DateTime.UtcNow;
    public decimal RefundAmount { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? Notes { get; set; }
    public int ProcessedBy { get; set; }

    public Sale Sale { get; set; } = null!;
    public SaleItem SaleItem { get; set; } = null!;
    public User ProcessedByUser { get; set; } = null!;
}
