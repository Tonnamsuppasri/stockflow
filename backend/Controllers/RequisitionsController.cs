using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StockFlow.Api.Data;
using StockFlow.Api.DTOs;
using StockFlow.Api.Models;

namespace StockFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class RequisitionsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<RequisitionResponse>>> GetAll(
        [FromQuery] RequisitionStatus? status)
    {
        var currentUserId = GetCurrentUserId();
        var isAdmin = User.IsInRole("Admin");

        var query = db.Requisitions
            .AsNoTracking()
            .Include(r => r.Item)
            .Include(r => r.RequestedBy)
            .Include(r => r.ApprovedBy)
            .AsQueryable();

        if (!isAdmin)
        {
            query = query.Where(r => r.RequestedById == currentUserId);
        }

        if (status.HasValue)
        {
            query = query.Where(r => r.Status == status.Value);
        }

        var requisitions = await query
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        return Ok(requisitions.Select(ToResponse).ToList());
    }

    [HttpPost]
    public async Task<ActionResult<RequisitionResponse>> Create(CreateRequisitionRequest request)
    {
        var currentUserId = GetCurrentUserId();

        var item = await db.Items.AsNoTracking().FirstOrDefaultAsync(i => i.Id == request.ItemId);
        if (item is null)
        {
            return NotFound(new { message = "Item not found." });
        }

        if (request.Quantity > item.Quantity)
        {
            return BadRequest(new
            {
                message = $"Requested quantity ({request.Quantity}) exceeds available stock ({item.Quantity})."
            });
        }

        var requisition = new Requisition
        {
            ItemId = request.ItemId,
            RequestedById = currentUserId,
            Quantity = request.Quantity,
            Status = RequisitionStatus.Pending,
            Note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        db.Requisitions.Add(requisition);
        await db.SaveChangesAsync();

        var created = await db.Requisitions
            .AsNoTracking()
            .Include(r => r.Item)
            .Include(r => r.RequestedBy)
            .Include(r => r.ApprovedBy)
            .FirstAsync(r => r.Id == requisition.Id);

        return StatusCode(StatusCodes.Status201Created, ToResponse(created));
    }

    [HttpPatch("{id:guid}/approve")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<RequisitionResponse>> Approve(
        Guid id,
        ReviewRequisitionRequest? request)
    {
        var adminId = GetCurrentUserId();

        // Update both requisition status and item quantity atomically
        await using var tx = await db.Database.BeginTransactionAsync();

        var requisition = await db.Requisitions
            .Include(r => r.Item)
            .Include(r => r.RequestedBy)
            .Include(r => r.ApprovedBy)
            .FirstOrDefaultAsync(r => r.Id == id);

        if (requisition is null)
        {
            return NotFound(new { message = "Requisition not found." });
        }

        if (requisition.Status != RequisitionStatus.Pending)
        {
            return BadRequest(new { message = "Only pending requisitions can be approved." });
        }

        if (requisition.Item.Quantity < requisition.Quantity)
        {
            return BadRequest(new
            {
                message = $"Insufficient stock. Available: {requisition.Item.Quantity}, Requested: {requisition.Quantity}."
            });
        }

        requisition.Item.Quantity -= requisition.Quantity;
        requisition.Item.UpdatedAt = DateTime.UtcNow;

        requisition.Status = RequisitionStatus.Approved;
        requisition.ApprovedById = adminId;
        requisition.ReviewedAt = DateTime.UtcNow;

        if (!string.IsNullOrWhiteSpace(request?.Note))
        {
            requisition.Note = string.IsNullOrWhiteSpace(requisition.Note)
                ? request.Note.Trim()
                : $"{requisition.Note} | Admin: {request.Note.Trim()}";
        }

        await db.SaveChangesAsync();
        await tx.CommitAsync();

        var updated = await db.Requisitions
            .AsNoTracking()
            .Include(r => r.Item)
            .Include(r => r.RequestedBy)
            .Include(r => r.ApprovedBy)
            .FirstAsync(r => r.Id == id);

        return Ok(ToResponse(updated));
    }

    [HttpPatch("{id:guid}/reject")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<RequisitionResponse>> Reject(
        Guid id,
        ReviewRequisitionRequest? request)
    {
        var adminId = GetCurrentUserId();

        var requisition = await db.Requisitions
            .Include(r => r.Item)
            .Include(r => r.RequestedBy)
            .Include(r => r.ApprovedBy)
            .FirstOrDefaultAsync(r => r.Id == id);

        if (requisition is null)
        {
            return NotFound(new { message = "Requisition not found." });
        }

        if (requisition.Status != RequisitionStatus.Pending)
        {
            return BadRequest(new { message = "Only pending requisitions can be rejected." });
        }

        requisition.Status = RequisitionStatus.Rejected;
        requisition.ApprovedById = adminId;
        requisition.ReviewedAt = DateTime.UtcNow;

        if (!string.IsNullOrWhiteSpace(request?.Note))
        {
            requisition.Note = string.IsNullOrWhiteSpace(requisition.Note)
                ? request.Note.Trim()
                : $"{requisition.Note} | Admin: {request.Note.Trim()}";
        }

        await db.SaveChangesAsync();

        var updated = await db.Requisitions
            .AsNoTracking()
            .Include(r => r.Item)
            .Include(r => r.RequestedBy)
            .Include(r => r.ApprovedBy)
            .FirstAsync(r => r.Id == id);

        return Ok(ToResponse(updated));
    }

    [HttpGet("export")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ExportCsv()
    {
        var requisitions = await db.Requisitions
            .AsNoTracking()
            .Include(r => r.Item)
            .Include(r => r.RequestedBy)
            .Include(r => r.ApprovedBy)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        var sb = new StringBuilder();
        sb.AppendLine("Id,CreatedAt,ItemSku,ItemName,Quantity,Status,RequestedBy,ApprovedBy,Note");

        foreach (var r in requisitions)
        {
            sb.AppendLine(string.Join(",",
                EscapeCsv(r.Id.ToString()),
                EscapeCsv(r.CreatedAt.ToString("O")),
                EscapeCsv(r.Item.Sku),
                EscapeCsv(r.Item.Name),
                r.Quantity,
                EscapeCsv(r.Status.ToString()),
                EscapeCsv(r.RequestedBy.Name),
                EscapeCsv(r.ApprovedBy?.Name ?? string.Empty),
                EscapeCsv(r.Note ?? string.Empty)));
        }

        var bytes = Encoding.UTF8.GetBytes(sb.ToString());
        return File(bytes, "text/csv", "requisitions.csv");
    }

    private Guid GetCurrentUserId()
    {
        var value = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(value, out var userId))
        {
            throw new UnauthorizedAccessException("User ID claim is missing or invalid.");
        }

        return userId;
    }

    private static string EscapeCsv(string value)
    {
        if (value.Contains('"') || value.Contains(',') || value.Contains('\n') || value.Contains('\r'))
        {
            return $"\"{value.Replace("\"", "\"\"")}\"";
        }

        return value;
    }

    private static RequisitionResponse ToResponse(Requisition r) => new(
        r.Id,
        r.ItemId,
        r.Item.Sku,
        r.Item.Name,
        r.RequestedById,
        r.RequestedBy.Name,
        r.Quantity,
        r.Status.ToString(),
        r.Note,
        r.ApprovedById,
        r.ApprovedBy?.Name,
        r.CreatedAt,
        r.ReviewedAt);
}
