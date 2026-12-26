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
public class ItemsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<ItemResponse>>> GetAll(
        [FromQuery] string? search,
        [FromQuery] string? category,
        [FromQuery] bool lowStockOnly = false)
    {
        var query = db.Items.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(i =>
                i.Sku.ToLower().Contains(term) ||
                i.Name.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(category))
        {
            var cat = category.Trim().ToLower();
            query = query.Where(i => i.Category.ToLower() == cat);
        }

        if (lowStockOnly)
        {
            query = query.Where(i => i.Quantity <= i.MinStock);
        }

        var items = await query
            .OrderBy(i => i.Sku)
            .Select(i => new ItemResponse(
                i.Id,
                i.Sku,
                i.Name,
                i.Category,
                i.Quantity,
                i.MinStock,
                i.Quantity <= i.MinStock,
                i.UpdatedAt))
            .ToListAsync();

        return Ok(items);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ItemResponse>> GetById(Guid id)
    {
        var item = await db.Items.AsNoTracking().FirstOrDefaultAsync(i => i.Id == id);
        if (item is null)
        {
            return NotFound(new { message = "Item not found." });
        }

        return Ok(ToResponse(item));
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ItemResponse>> Create(CreateItemRequest request)
    {
        var sku = request.Sku.Trim();
        var exists = await db.Items.AnyAsync(i => i.Sku.ToLower() == sku.ToLower());
        if (exists)
        {
            return Conflict(new { message = $"SKU '{sku}' already exists." });
        }

        var item = new Item
        {
            Sku = sku,
            Name = request.Name.Trim(),
            Category = request.Category.Trim(),
            Quantity = request.Quantity,
            MinStock = request.MinStock,
            UpdatedAt = DateTime.UtcNow
        };

        db.Items.Add(item);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = item.Id }, ToResponse(item));
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<ItemResponse>> Update(Guid id, UpdateItemRequest request)
    {
        var item = await db.Items.FirstOrDefaultAsync(i => i.Id == id);
        if (item is null)
        {
            return NotFound(new { message = "Item not found." });
        }

        var sku = request.Sku.Trim();
        var duplicate = await db.Items.AnyAsync(i => i.Id != id && i.Sku.ToLower() == sku.ToLower());
        if (duplicate)
        {
            return Conflict(new { message = $"SKU '{sku}' already exists." });
        }

        item.Sku = sku;
        item.Name = request.Name.Trim();
        item.Category = request.Category.Trim();
        item.Quantity = request.Quantity;
        item.MinStock = request.MinStock;
        item.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();

        return Ok(ToResponse(item));
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var item = await db.Items.FirstOrDefaultAsync(i => i.Id == id);
        if (item is null)
        {
            return NotFound(new { message = "Item not found." });
        }

        var hasRequisitions = await db.Requisitions.AnyAsync(r => r.ItemId == id);
        if (hasRequisitions)
        {
            return Conflict(new { message = "Cannot delete item referenced by existing requisitions." });
        }

        db.Items.Remove(item);
        await db.SaveChangesAsync();

        return NoContent();
    }

    private static ItemResponse ToResponse(Item item) => new(
        item.Id,
        item.Sku,
        item.Name,
        item.Category,
        item.Quantity,
        item.MinStock,
        item.Quantity <= item.MinStock,
        item.UpdatedAt);
}
