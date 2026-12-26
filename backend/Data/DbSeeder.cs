using Microsoft.EntityFrameworkCore;
using StockFlow.Api.Models;

namespace StockFlow.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db)
    {
        if (!await db.Users.AnyAsync())
        {
            db.Users.AddRange(
                new User
                {
                    Name = "Admin User",
                    Email = "admin@stockflow.local",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin123!"),
                    Role = UserRole.Admin
                },
                new User
                {
                    Name = "Staff User",
                    Email = "staff@stockflow.local",
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword("Staff123!"),
                    Role = UserRole.Staff
                }
            );
        }

        if (!await db.Items.AnyAsync())
        {
            db.Items.AddRange(
                new Item
                {
                    Sku = "IT-001",
                    Name = "Mechanical Keyboard",
                    Category = "IT Equipment",
                    Quantity = 15,
                    MinStock = 5
                },
                new Item
                {
                    Sku = "IT-002",
                    Name = "Wireless Mouse",
                    Category = "IT Equipment",
                    Quantity = 4,
                    MinStock = 5
                },
                new Item
                {
                    Sku = "IT-003",
                    Name = "USB-C Hub",
                    Category = "IT Equipment",
                    Quantity = 12,
                    MinStock = 3
                },
                new Item
                {
                    Sku = "OFF-001",
                    Name = "A4 Copy Paper",
                    Category = "Office Supplies",
                    Quantity = 30,
                    MinStock = 10
                },
                new Item
                {
                    Sku = "OFF-002",
                    Name = "Whiteboard Marker Set",
                    Category = "Office Supplies",
                    Quantity = 2,
                    MinStock = 5
                }
            );
        }

        await db.SaveChangesAsync();
    }
}
