using CarParts.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace CarParts.Application.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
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
