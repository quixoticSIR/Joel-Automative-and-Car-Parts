namespace CarParts.Domain.Entities;

public class Sale
{
    public int Id { get; set; }
    public string SaleNumber { get; set; } = string.Empty;
    public int? CustomerId { get; set; }
    public int UserId { get; set; }
    public DateTime SaleDate { get; set; } = DateTime.UtcNow;
    public decimal SubTotal { get; set; }
    public decimal Discount { get; set; }
    public decimal TotalAmount { get; set; }
    public string PaymentMethod { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Customer? Customer { get; set; }
    public User User { get; set; } = null!;
    public ICollection<SaleItem> Items { get; set; } = [];
    public ICollection<CarSaleItem> CarItems { get; set; } = [];
    public Invoice? Invoice { get; set; }
    public ICollection<Return> Returns { get; set; } = [];
}
