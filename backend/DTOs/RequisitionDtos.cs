using System.ComponentModel.DataAnnotations;

namespace StockFlow.Api.DTOs;

public record RequisitionResponse(
    Guid Id,
    Guid ItemId,
    string ItemSku,
    string ItemName,
    Guid RequestedById,
    string RequestedByName,
    int Quantity,
    string Status,
    string? Note,
    Guid? ApprovedById,
    string? ApprovedByName,
    DateTime CreatedAt,
    DateTime? ReviewedAt
);

public class CreateRequisitionRequest
{
    [Required]
    public Guid ItemId { get; set; }

    [Range(1, int.MaxValue)]
    public int Quantity { get; set; }

    [MaxLength(500)]
    public string? Note { get; set; }
}

public class ReviewRequisitionRequest
{
    [MaxLength(500)]
    public string? Note { get; set; }
}
