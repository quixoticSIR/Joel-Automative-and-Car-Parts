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
        var hasCustomerAddress = await context.Database
            .SqlQueryRaw<int>("SELECT COUNT(*) AS Value FROM pragma_table_info('Customers') WHERE name = 'Address'")
            .SingleAsync() > 0;
        if (!hasCustomerAddress)
            await context.Database.ExecuteSqlRawAsync("ALTER TABLE \"Customers\" ADD COLUMN \"Address\" TEXT NULL");

        await context.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS "CarInventory" (
                "Id" INTEGER NOT NULL CONSTRAINT "PK_CarInventory" PRIMARY KEY AUTOINCREMENT,
                "Make" TEXT NOT NULL,
                "Model" TEXT NOT NULL,
                "Year" INTEGER NOT NULL,
                "VIN" TEXT NOT NULL,
                "RegistrationNumber" TEXT NOT NULL,
                "EngineNumber" TEXT NOT NULL,
                "EngineType" TEXT NOT NULL,
                "Transmission" TEXT NOT NULL,
                "Colour" TEXT NOT NULL,
                "Condition" TEXT NOT NULL,
                "Description" TEXT NULL,
                "CostPrice" TEXT NOT NULL,
                "SellingPrice" TEXT NOT NULL,
                "Status" TEXT NOT NULL,
                "CreatedAt" TEXT NOT NULL,
                "UpdatedAt" TEXT NOT NULL
            );
            CREATE UNIQUE INDEX IF NOT EXISTS "IX_CarInventory_VIN" ON "CarInventory" ("VIN");
            CREATE TABLE IF NOT EXISTS "CarSaleItems" (
                "Id" INTEGER NOT NULL CONSTRAINT "PK_CarSaleItems" PRIMARY KEY AUTOINCREMENT,
                "SaleId" INTEGER NOT NULL,
                "CarInventoryId" INTEGER NOT NULL,
                "CostPrice" TEXT NOT NULL,
                "UnitPrice" TEXT NOT NULL,
                "Discount" TEXT NOT NULL,
                "TotalPrice" TEXT NOT NULL,
                CONSTRAINT "FK_CarSaleItems_Sales_SaleId" FOREIGN KEY ("SaleId") REFERENCES "Sales" ("Id") ON DELETE CASCADE,
                CONSTRAINT "FK_CarSaleItems_CarInventory_CarInventoryId" FOREIGN KEY ("CarInventoryId") REFERENCES "CarInventory" ("Id") ON DELETE RESTRICT
            );
            CREATE INDEX IF NOT EXISTS "IX_CarSaleItems_SaleId" ON "CarSaleItems" ("SaleId");
            CREATE INDEX IF NOT EXISTS "IX_CarSaleItems_CarInventoryId" ON "CarSaleItems" ("CarInventoryId");
            CREATE TABLE IF NOT EXISTS "Quotes" (
                "Id" INTEGER NOT NULL CONSTRAINT "PK_Quotes" PRIMARY KEY AUTOINCREMENT,
                "QuoteNumber" TEXT NOT NULL,
                "CustomerId" INTEGER NOT NULL,
                "CreatedBy" INTEGER NOT NULL,
                "CreatedAt" TEXT NOT NULL,
                "SubTotal" TEXT NOT NULL,
                "Discount" TEXT NOT NULL,
                "TaxAmount" TEXT NOT NULL,
                "TotalAmount" TEXT NOT NULL,
                "Status" TEXT NOT NULL,
                "ConvertedSaleId" INTEGER NULL,
                "ConvertedAt" TEXT NULL,
                CONSTRAINT "FK_Quotes_Customers_CustomerId" FOREIGN KEY ("CustomerId") REFERENCES "Customers" ("Id") ON DELETE RESTRICT,
                CONSTRAINT "FK_Quotes_Users_CreatedBy" FOREIGN KEY ("CreatedBy") REFERENCES "Users" ("Id") ON DELETE RESTRICT,
                CONSTRAINT "FK_Quotes_Sales_ConvertedSaleId" FOREIGN KEY ("ConvertedSaleId") REFERENCES "Sales" ("Id") ON DELETE SET NULL
            );
            CREATE UNIQUE INDEX IF NOT EXISTS "IX_Quotes_QuoteNumber" ON "Quotes" ("QuoteNumber");
            CREATE UNIQUE INDEX IF NOT EXISTS "IX_Quotes_ConvertedSaleId" ON "Quotes" ("ConvertedSaleId");
            CREATE TABLE IF NOT EXISTS "QuoteItems" (
                "Id" INTEGER NOT NULL CONSTRAINT "PK_QuoteItems" PRIMARY KEY AUTOINCREMENT,
                "QuoteId" INTEGER NOT NULL,
                "ItemType" TEXT NOT NULL,
                "PartId" INTEGER NULL,
                "CarInventoryId" INTEGER NULL,
                "Description" TEXT NOT NULL,
                "Details" TEXT NULL,
                "Quantity" INTEGER NOT NULL,
                "UnitPrice" TEXT NOT NULL,
                "Discount" TEXT NOT NULL,
                "TotalPrice" TEXT NOT NULL,
                CONSTRAINT "FK_QuoteItems_Quotes_QuoteId" FOREIGN KEY ("QuoteId") REFERENCES "Quotes" ("Id") ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS "IX_QuoteItems_QuoteId" ON "QuoteItems" ("QuoteId");
            """);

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
