using System.ComponentModel.DataAnnotations;

namespace StockFlow.Api.DTOs;

public record ItemResponse(
    Guid Id,
    string Sku,
    string Name,
    string Category,
    int Quantity,
    int MinStock,
    bool IsLowStock,
    DateTime UpdatedAt
);

public class CreateItemRequest
{
    [Required]
    [MaxLength(50)]
    public string Sku { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(80)]
    public string Category { get; set; } = string.Empty;

    [Range(0, int.MaxValue)]
    public int Quantity { get; set; }

    [Range(0, int.MaxValue)]
    public int MinStock { get; set; }
}

public class UpdateItemRequest
{
    [Required]
    [MaxLength(50)]
    public string Sku { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(80)]
    public string Category { get; set; } = string.Empty;

    [Range(0, int.MaxValue)]
    public int Quantity { get; set; }

    [Range(0, int.MaxValue)]
    public int MinStock { get; set; }
}
