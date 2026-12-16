namespace CarParts.Domain.Entities;

public class CarSaleItem
{
    public int Id { get; set; }
    public int SaleId { get; set; }
    public int CarInventoryId { get; set; }
    public decimal CostPrice { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal Discount { get; set; }
    public decimal TotalPrice { get; set; }

    public Sale Sale { get; set; } = null!;
    public CarInventory CarInventory { get; set; } = null!;
}
