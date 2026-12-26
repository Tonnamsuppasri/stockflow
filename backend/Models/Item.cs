namespace StockFlow.Api.Models;

public class Item
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Sku { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public int MinStock { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
