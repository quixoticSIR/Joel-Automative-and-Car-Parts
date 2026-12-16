using CarParts.Application.DTOs;
using CarParts.Domain.Constants;
using CarParts.Application.Data;
using Microsoft.EntityFrameworkCore;

namespace CarParts.Application.Services;

public class DashboardService(AppDbContext context, InventoryService inventoryService, SalesService salesService)
{
    public async Task<DashboardDto> GetDashboardAsync()
    {
        var parts = await context.Parts.ToListAsync();
        var now = DateTime.UtcNow;
        var startOfDay = now.Date;
        var startOfWeek = now.Date.AddDays(-(int)now.DayOfWeek);
        var startOfMonth = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);

        var completedSales = await context.Sales
            .Where(s => s.Status == SaleStatuses.Completed)
            .ToListAsync();

        var todaySales = completedSales.Where(s => s.SaleDate >= startOfDay).Sum(s => s.TotalAmount);
        var weeklySales = completedSales.Where(s => s.SaleDate >= startOfWeek).Sum(s => s.TotalAmount);
        var monthlySales = completedSales.Where(s => s.SaleDate >= startOfMonth).Sum(s => s.TotalAmount);

        var soldPartIds = await context.SaleItems
            .Where(si => si.Sale.Status == SaleStatuses.Completed)
            .Select(si => new { si.PartId, si.Quantity })
            .ToListAsync();

        var costOfGoods = soldPartIds
            .Join(parts, si => si.PartId, p => p.Id, (si, p) => p.CostPrice * si.Quantity)
            .Sum();
        costOfGoods += await context.CarSaleItems
            .Where(item => item.Sale.Status == SaleStatuses.Completed)
            .SumAsync(item => item.CostPrice);
        var cars = await context.CarInventory.ToListAsync();

        var inventory = new InventoryStats(
            parts.Count,
            parts.Count(p => p.Status == PartStatuses.Available),
            parts.Count(p => p.Status == PartStatuses.Sold),
            parts.Count(p => p.Status == PartStatuses.Reserved),
            parts.Count(p => p.Status == PartStatuses.Damaged),
            parts.Count(p => p.Status == PartStatuses.Available && p.Quantity <= 1 && p.Quantity > 0),
            cars.Count,
            cars.Count(c => c.Status == CarInventoryStatuses.Available),
            cars.Count(c => c.Status == CarInventoryStatuses.Sold));

        var sales = new SalesStats(todaySales, weeklySales, monthlySales, completedSales.Count);
        var totalRevenue = completedSales.Sum(s => s.TotalAmount);
        var financial = new FinancialStats(totalRevenue, costOfGoods, totalRevenue - costOfGoods);

        var recentSales = await salesService.GetSalesAsync();
        var recentParts = await inventoryService.SearchPartsAsync(new PartSearchRequest(null, null, null, null, null, null, null, null, null));
        var recentMovements = await inventoryService.GetStockMovementsAsync();
        var recentReturns = await salesService.GetReturnsAsync();

        return new DashboardDto(
            inventory,
            sales,
            financial,
            recentSales.Take(5).ToList(),
            recentParts.Take(5).ToList(),
            recentMovements.Take(5).ToList(),
            recentReturns.Take(5).ToList());
    }
}
