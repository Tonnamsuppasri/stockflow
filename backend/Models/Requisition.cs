namespace StockFlow.Api.Models;

public enum RequisitionStatus
{
    Pending,
    Approved,
    Rejected
}

public class Requisition
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid ItemId { get; set; }
    public Item Item { get; set; } = null!;

    public Guid RequestedById { get; set; }
    public User RequestedBy { get; set; } = null!;

    public int Quantity { get; set; }
    public RequisitionStatus Status { get; set; } = RequisitionStatus.Pending;
    public string? Note { get; set; }

    public Guid? ApprovedById { get; set; }
    public User? ApprovedBy { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReviewedAt { get; set; }
}
