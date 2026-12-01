using CarParts.Domain.Constants;
using CarParts.Domain.Entities;
using CarParts.Application.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CarParts.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, string connectionString)
    {
        services.AddDbContext<AppDbContext>(options =>
            options.UseSqlite(connectionString));

        return services;
    }

    public static async Task SeedDatabaseAsync(this IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await context.Database.EnsureCreatedAsync();

        if (await context.Users.AnyAsync()) return;

        context.Users.Add(new User
        {
            FirstName = "Admin",
            LastName = "User",
            Username = "admin",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(Environment.GetEnvironmentVariable("CARPARTS_ADMIN_PASSWORD")
                ?? throw new InvalidOperationException("Set CARPARTS_ADMIN_PASSWORD before starting a new database.")),
            Role = UserRoles.Admin,
            IsActive = true
        });

        context.Users.Add(new User
        {
            FirstName = "Sales",
            LastName = "Staff",
            Username = "sales",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(Environment.GetEnvironmentVariable("CARPARTS_SALES_PASSWORD")
                ?? throw new InvalidOperationException("Set CARPARTS_SALES_PASSWORD before starting a new database.")),
            Role = UserRoles.Sales,
            IsActive = true
        });

        var categories = new[]
        {
            "Engines", "Gearboxes", "Electrical", "Body Parts", "Suspension",
            "Brakes", "Interior", "Lights", "Wheels", "Accessories"
        };

        foreach (var name in categories)
        {
            context.Categories.Add(new Category { Name = name, IsActive = true });
        }

        var locations = new[]
        {
            ("A01 - Engines", "Engine storage area"),
            ("A02 - Gearboxes", "Gearbox storage area"),
            ("B01 - Electrical", "Electrical components"),
            ("B02 - Alternators", "Alternators and starters"),
            ("C01 - Doors", "Body panels and doors"),
            ("C02 - Bumpers", "Bumpers and exterior trim")
        };

        foreach (var (name, desc) in locations)
        {
            context.Locations.Add(new Location { Name = name, Description = desc });
        }

        await context.SaveChangesAsync();

        var electrical = await context.Categories.FirstAsync(c => c.Name == "Electrical");
        var altLocation = await context.Locations.FirstAsync(l => l.Name.StartsWith("B02"));
        var admin = await context.Users.FirstAsync(u => u.Username == "admin");

        var part = new Part
        {
            PartNumber = "27060-0T050",
            Name = "Alternator",
            Description = "Used Toyota Corolla alternator in good working condition",
            CategoryId = electrical.Id,
            LocationId = altLocation.Id,
            Condition = PartConditions.Good,
            CostPrice = 800,
            SellingPrice = 1500,
            Quantity = 1,
            Status = PartStatuses.Available,
            WarrantyDays = 30
        };
        context.Parts.Add(part);
        await context.SaveChangesAsync();

        context.StockMovements.Add(new StockMovement
        {
            PartId = part.Id,
            MovementType = MovementTypes.StockIn,
            Quantity = 1,
            Reference = $"PART-{part.Id}",
            Reason = "Initial stock",
            UserId = admin.Id
        });
        await context.SaveChangesAsync();
    }
}
