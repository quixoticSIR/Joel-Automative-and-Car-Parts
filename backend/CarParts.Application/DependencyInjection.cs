using CarParts.Application.Services;
using Microsoft.Extensions.DependencyInjection;

namespace CarParts.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<AuthService>();
        services.AddScoped<InventoryService>();
        services.AddScoped<SalesService>();
        services.AddScoped<DashboardService>();
        return services;
    }
}
