using CarParts.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace CarParts.Application.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
    public DbSet<CarInventory> CarInventory => Set<CarInventory>();
    public DbSet<CarSaleItem> CarSaleItems => Set<CarSaleItem>();
    public DbSet<Quote> Quotes => Set<Quote>();
    public DbSet<QuoteItem> QuoteItems => Set<QuoteItem>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Location> Locations => Set<Location>();
    public DbSet<Part> Parts => Set<Part>();
    public DbSet<PartImage> PartImages => Set<PartImage>();
    public DbSet<StockMovement> StockMovements => Set<StockMovement>();
    public DbSet<Sale> Sales => Set<Sale>();
    public DbSet<SaleItem> SaleItems => Set<SaleItem>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<Return> Returns => Set<Return>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(e =>
        {
            e.HasIndex(x => x.Username).IsUnique();
        });

        modelBuilder.Entity<Sale>(e =>
        {
            e.HasIndex(x => x.SaleNumber).IsUnique();
            e.HasOne(x => x.Invoice).WithOne(x => x.Sale).HasForeignKey<Invoice>(x => x.SaleId);
            e.HasMany(x => x.CarItems).WithOne(x => x.Sale).HasForeignKey(x => x.SaleId);
        });

        modelBuilder.Entity<CarInventory>(e =>
        {
            e.HasIndex(x => x.VIN).IsUnique();
            e.Property(x => x.CostPrice).HasPrecision(18, 2);
            e.Property(x => x.SellingPrice).HasPrecision(18, 2);
        });

        modelBuilder.Entity<CarSaleItem>(e =>
        {
            e.HasOne(x => x.CarInventory).WithMany(x => x.SaleItems)
                .HasForeignKey(x => x.CarInventoryId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => x.SaleId);
            e.HasIndex(x => x.CarInventoryId);
            e.Property(x => x.CostPrice).HasPrecision(18, 2);
            e.Property(x => x.UnitPrice).HasPrecision(18, 2);
            e.Property(x => x.Discount).HasPrecision(18, 2);
            e.Property(x => x.TotalPrice).HasPrecision(18, 2);
        });

        modelBuilder.Entity<Quote>(e =>
        {
            e.HasIndex(x => x.QuoteNumber).IsUnique();
            e.HasIndex(x => x.ConvertedSaleId).IsUnique();
            e.HasOne(x => x.Customer).WithMany().HasForeignKey(x => x.CustomerId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.CreatedByUser).WithMany().HasForeignKey(x => x.CreatedBy).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.ConvertedSale).WithMany().HasForeignKey(x => x.ConvertedSaleId).OnDelete(DeleteBehavior.SetNull);
            e.Property(x => x.SubTotal).HasPrecision(18, 2);
            e.Property(x => x.Discount).HasPrecision(18, 2);
            e.Property(x => x.TaxAmount).HasPrecision(18, 2);
            e.Property(x => x.TotalAmount).HasPrecision(18, 2);
        });

        modelBuilder.Entity<QuoteItem>(e =>
        {
            e.Property(x => x.UnitPrice).HasPrecision(18, 2);
            e.Property(x => x.Discount).HasPrecision(18, 2);
            e.Property(x => x.TotalPrice).HasPrecision(18, 2);
        });

        modelBuilder.Entity<Invoice>(e =>
        {
            e.HasIndex(x => x.InvoiceNumber).IsUnique();
        });

        modelBuilder.Entity<Payment>(e =>
        {
            e.HasOne(x => x.ReceivedByUser).WithMany(x => x.PaymentsReceived).HasForeignKey(x => x.ReceivedBy);
        });

        modelBuilder.Entity<Return>(e =>
        {
            e.HasOne(x => x.ProcessedByUser).WithMany(x => x.ReturnsProcessed).HasForeignKey(x => x.ProcessedBy);
        });

        modelBuilder.Entity<Part>(e =>
        {
            e.Property(x => x.CostPrice).HasPrecision(18, 2);
            e.Property(x => x.SellingPrice).HasPrecision(18, 2);
        });

        modelBuilder.Entity<Sale>(e =>
        {
            e.Property(x => x.SubTotal).HasPrecision(18, 2);
            e.Property(x => x.Discount).HasPrecision(18, 2);
            e.Property(x => x.TotalAmount).HasPrecision(18, 2);
        });

        modelBuilder.Entity<SaleItem>(e =>
        {
            e.Property(x => x.UnitPrice).HasPrecision(18, 2);
            e.Property(x => x.Discount).HasPrecision(18, 2);
            e.Property(x => x.TotalPrice).HasPrecision(18, 2);
        });

        modelBuilder.Entity<Invoice>(e =>
        {
            e.Property(x => x.SubTotal).HasPrecision(18, 2);
            e.Property(x => x.Discount).HasPrecision(18, 2);
            e.Property(x => x.TaxAmount).HasPrecision(18, 2);
            e.Property(x => x.TotalAmount).HasPrecision(18, 2);
        });

        modelBuilder.Entity<Payment>(e =>
        {
            e.Property(x => x.Amount).HasPrecision(18, 2);
        });

        modelBuilder.Entity<Return>(e =>
        {
            e.Property(x => x.RefundAmount).HasPrecision(18, 2);
        });
    }
}
