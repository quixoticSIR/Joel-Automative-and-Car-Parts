namespace CarParts.Domain.Entities;

public class CarInventory
{
    public int Id { get; set; }
    public string Make { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public int Year { get; set; }
    public string VIN { get; set; } = string.Empty;
    public string RegistrationNumber { get; set; } = string.Empty;
    public string EngineNumber { get; set; } = string.Empty;
    public string EngineType { get; set; } = string.Empty;
    public string Transmission { get; set; } = string.Empty;
    public string Colour { get; set; } = string.Empty;
    public string Condition { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal CostPrice { get; set; }
    public decimal SellingPrice { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<CarSaleItem> SaleItems { get; set; } = [];
}
