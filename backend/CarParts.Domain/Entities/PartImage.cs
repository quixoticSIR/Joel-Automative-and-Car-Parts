namespace CarParts.Domain.Entities;

public class PartImage
{
    public int Id { get; set; }
    public int PartId { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public bool IsPrimary { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Part Part { get; set; } = null!;
}
