namespace CarParts.Domain.Entities;

public class Part
{
    public int Id { get; set; }
    public string PartNumber { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int CategoryId { get; set; }
    public int? VehicleId { get; set; }
    public int LocationId { get; set; }
    public string Condition { get; set; } = string.Empty;
    public decimal CostPrice { get; set; }
    public decimal SellingPrice { get; set; }
    public int Quantity { get; set; } = 1;
    public string Status { get; set; } = string.Empty;
    public int WarrantyDays { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public Category Category { get; set; } = null!;
    public Vehicle? Vehicle { get; set; }
    public Location Location { get; set; } = null!;
    public ICollection<PartImage> Images { get; set; } = [];
    public ICollection<StockMovement> StockMovements { get; set; } = [];
    public ICollection<SaleItem> SaleItems { get; set; } = [];
}
