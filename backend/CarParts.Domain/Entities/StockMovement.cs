namespace CarParts.Domain.Entities;

public class StockMovement
{
    public int Id { get; set; }
    public int PartId { get; set; }
    public string MovementType { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public string? Reference { get; set; }
    public string? Reason { get; set; }
    public int UserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Part Part { get; set; } = null!;
    public User User { get; set; } = null!;
}
