namespace CarParts.Domain.Entities;

public class Payment
{
    public int Id { get; set; }
    public int InvoiceId { get; set; }
    public decimal Amount { get; set; }
    public string PaymentMethod { get; set; } = string.Empty;
    public DateTime PaymentDate { get; set; } = DateTime.UtcNow;
    public string? Reference { get; set; }
    public string Status { get; set; } = string.Empty;
    public int ReceivedBy { get; set; }

    public Invoice Invoice { get; set; } = null!;
    public User ReceivedByUser { get; set; } = null!;
}
