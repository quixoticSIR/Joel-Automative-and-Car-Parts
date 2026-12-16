using CarParts.Application.DTOs;
using CarParts.Domain.Constants;
using CarParts.Domain.Entities;
using CarParts.Application.Data;
using Microsoft.EntityFrameworkCore;

namespace CarParts.Application.Services;

public class InventoryService(AppDbContext context)
{
    public async Task<List<CarInventoryDto>> GetCarsAsync(string? search = null)
    {
        var query = context.CarInventory.AsQueryable();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.ToLower();
            query = query.Where(c =>
                c.Make.ToLower().Contains(term) ||
                c.Model.ToLower().Contains(term) ||
                c.VIN.ToLower().Contains(term) ||
                c.RegistrationNumber.ToLower().Contains(term));
        }

        var cars = await query.OrderByDescending(c => c.CreatedAt).ToListAsync();
        return cars.Select(MapCar).ToList();
    }

    public async Task<CarInventoryDto> CreateCarAsync(CreateCarRequest request)
    {
        ValidateCar(request.Make, request.Model, request.Year, request.VIN, request.CostPrice, request.SellingPrice, request.Condition);
        if (await context.CarInventory.AnyAsync(c => c.VIN == request.VIN))
            throw new InvalidOperationException("A car with this VIN already exists.");

        var car = new CarInventory
        {
            Make = request.Make,
            Model = request.Model,
            Year = request.Year,
            VIN = request.VIN,
            RegistrationNumber = request.RegistrationNumber,
            EngineNumber = request.EngineNumber,
            EngineType = request.EngineType,
            Transmission = request.Transmission,
            Colour = request.Colour,
            Condition = request.Condition,
            Description = request.Description,
            CostPrice = request.CostPrice,
            SellingPrice = request.SellingPrice,
            Status = CarInventoryStatuses.Available
        };
        context.CarInventory.Add(car);
        await context.SaveChangesAsync();
        return MapCar(car);
    }

    public async Task<CarInventoryDto?> UpdateCarAsync(int id, UpdateCarRequest request)
    {
        var car = await context.CarInventory.FindAsync(id);
        if (car is null) return null;
        if (car.Status != CarInventoryStatuses.Available)
            throw new InvalidOperationException("Only cars that are available for sale can be edited.");

        ValidateCar(request.Make, request.Model, request.Year, request.VIN, request.CostPrice, request.SellingPrice, request.Condition);
        if (await context.CarInventory.AnyAsync(c => c.Id != id && c.VIN == request.VIN))
            throw new InvalidOperationException("A car with this VIN already exists.");

        car.Make = request.Make;
        car.Model = request.Model;
        car.Year = request.Year;
        car.VIN = request.VIN;
        car.RegistrationNumber = request.RegistrationNumber;
        car.EngineNumber = request.EngineNumber;
        car.EngineType = request.EngineType;
        car.Transmission = request.Transmission;
        car.Colour = request.Colour;
        car.Condition = request.Condition;
        car.Description = request.Description;
        car.CostPrice = request.CostPrice;
        car.SellingPrice = request.SellingPrice;
        car.UpdatedAt = DateTime.UtcNow;
        await context.SaveChangesAsync();
        return MapCar(car);
    }

    private static void ValidateCar(string make, string model, int year, string vin, decimal costPrice, decimal sellingPrice, string condition)
    {
        if (string.IsNullOrWhiteSpace(make) || string.IsNullOrWhiteSpace(model) || string.IsNullOrWhiteSpace(vin))
            throw new InvalidOperationException("Make, model and VIN are required.");
        if (year < 1886 || year > DateTime.UtcNow.Year + 1)
            throw new InvalidOperationException("Enter a valid model year.");
        if (costPrice < 0 || sellingPrice < 0 || decimal.Round(costPrice, 2) != costPrice || decimal.Round(sellingPrice, 2) != sellingPrice)
            throw new InvalidOperationException("Prices must be non-negative amounts in whole cents.");
        if (condition is not (PartConditions.Good or PartConditions.Fair or PartConditions.Poor))
            throw new InvalidOperationException("Select a valid car condition.");
    }

    private static CarInventoryDto MapCar(CarInventory car) => new(
        car.Id, car.Make, car.Model, car.Year, car.VIN, car.RegistrationNumber,
        car.EngineNumber, car.EngineType, car.Transmission, car.Colour, car.Condition,
        car.Description, car.CostPrice, car.SellingPrice, car.Status, car.CreatedAt, car.UpdatedAt);

    public async Task<List<CustomerDto>> GetCustomersAsync(string? search = null)
    {
        var query = context.Customers.AsQueryable();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.ToLower();
            query = query.Where(c =>
                c.FirstName.ToLower().Contains(term) ||
                c.LastName.ToLower().Contains(term) ||
                c.Phone.Contains(term) ||
                (c.Address != null && c.Address.ToLower().Contains(term)) ||
                (c.Email != null && c.Email.ToLower().Contains(term)));
        }

        return await query.OrderBy(c => c.LastName).ThenBy(c => c.FirstName)
            .Select(c => new CustomerDto(c.Id, c.FirstName, c.LastName, c.Phone, c.Email, c.Address, c.CreatedAt))
            .ToListAsync();
    }

    public async Task<CustomerDto> CreateCustomerAsync(CreateCustomerRequest request)
    {
        var customer = new Customer
        {
            FirstName = request.FirstName,
            LastName = request.LastName,
            Phone = request.Phone,
            Email = request.Email,
            Address = request.Address
        };
        context.Customers.Add(customer);
        await context.SaveChangesAsync();
        return new CustomerDto(customer.Id, customer.FirstName, customer.LastName, customer.Phone, customer.Email, customer.Address, customer.CreatedAt);
    }

    public async Task<CustomerDto?> UpdateCustomerAsync(int id, UpdateCustomerRequest request)
    {
        var customer = await context.Customers.FindAsync(id);
        if (customer is null) return null;
        customer.FirstName = request.FirstName;
        customer.LastName = request.LastName;
        customer.Phone = request.Phone;
        customer.Email = request.Email;
        customer.Address = request.Address;
        await context.SaveChangesAsync();
        return new CustomerDto(customer.Id, customer.FirstName, customer.LastName, customer.Phone, customer.Email, customer.Address, customer.CreatedAt);
    }

    public async Task<List<VehicleDto>> GetVehiclesAsync(string? search = null)
    {
        var query = context.Vehicles.Include(v => v.Parts).AsQueryable();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.ToLower();
            query = query.Where(v =>
                v.Make.ToLower().Contains(term) ||
                v.Model.ToLower().Contains(term) ||
                v.VIN.ToLower().Contains(term) ||
                v.RegistrationNumber.ToLower().Contains(term));
        }

        return await query.OrderByDescending(v => v.CreatedAt)
            .Select(v => new VehicleDto(v.Id, v.Make, v.Model, v.Year, v.VIN, v.RegistrationNumber,
                v.EngineNumber, v.EngineType, v.Transmission, v.Colour, v.Status, v.CreatedAt, v.Parts.Count))
            .ToListAsync();
    }

    public async Task<VehicleDto> CreateVehicleAsync(CreateVehicleRequest request)
    {
        var vehicle = new Vehicle
        {
            Make = request.Make,
            Model = request.Model,
            Year = request.Year,
            VIN = request.VIN,
            RegistrationNumber = request.RegistrationNumber,
            EngineNumber = request.EngineNumber,
            EngineType = request.EngineType,
            Transmission = request.Transmission,
            Colour = request.Colour,
            Status = request.Status
        };
        context.Vehicles.Add(vehicle);
        await context.SaveChangesAsync();
        return new VehicleDto(vehicle.Id, vehicle.Make, vehicle.Model, vehicle.Year, vehicle.VIN,
            vehicle.RegistrationNumber, vehicle.EngineNumber, vehicle.EngineType, vehicle.Transmission,
            vehicle.Colour, vehicle.Status, vehicle.CreatedAt, 0);
    }

    public async Task<VehicleDto?> UpdateVehicleAsync(int id, UpdateVehicleRequest request)
    {
        var vehicle = await context.Vehicles.Include(v => v.Parts).FirstOrDefaultAsync(v => v.Id == id);
        if (vehicle is null) return null;
        vehicle.Make = request.Make;
        vehicle.Model = request.Model;
        vehicle.Year = request.Year;
        vehicle.VIN = request.VIN;
        vehicle.RegistrationNumber = request.RegistrationNumber;
        vehicle.EngineNumber = request.EngineNumber;
        vehicle.EngineType = request.EngineType;
        vehicle.Transmission = request.Transmission;
        vehicle.Colour = request.Colour;
        vehicle.Status = request.Status;
        await context.SaveChangesAsync();
        return new VehicleDto(vehicle.Id, vehicle.Make, vehicle.Model, vehicle.Year, vehicle.VIN,
            vehicle.RegistrationNumber, vehicle.EngineNumber, vehicle.EngineType, vehicle.Transmission,
            vehicle.Colour, vehicle.Status, vehicle.CreatedAt, vehicle.Parts.Count);
    }

    public async Task<List<CategoryDto>> GetCategoriesAsync()
    {
        return await context.Categories.Include(c => c.Parts)
            .OrderBy(c => c.Name)
            .Select(c => new CategoryDto(c.Id, c.Name, c.Description, c.IsActive, c.Parts.Count))
            .ToListAsync();
    }

    public async Task<CategoryDto> CreateCategoryAsync(CreateCategoryRequest request)
    {
        var category = new Category { Name = request.Name, Description = request.Description, IsActive = true };
        context.Categories.Add(category);
        await context.SaveChangesAsync();
        return new CategoryDto(category.Id, category.Name, category.Description, category.IsActive, 0);
    }

    public async Task<CategoryDto?> UpdateCategoryAsync(int id, UpdateCategoryRequest request)
    {
        var category = await context.Categories.Include(c => c.Parts).FirstOrDefaultAsync(c => c.Id == id);
        if (category is null) return null;
        category.Name = request.Name;
        category.Description = request.Description;
        category.IsActive = request.IsActive;
        await context.SaveChangesAsync();
        return new CategoryDto(category.Id, category.Name, category.Description, category.IsActive, category.Parts.Count);
    }

    public async Task<List<LocationDto>> GetLocationsAsync()
    {
        return await context.Locations.Include(l => l.Parts)
            .OrderBy(l => l.Name)
            .Select(l => new LocationDto(l.Id, l.Name, l.Description, l.Parts.Count))
            .ToListAsync();
    }

    public async Task<LocationDto> CreateLocationAsync(CreateLocationRequest request)
    {
        var location = new Location { Name = request.Name, Description = request.Description };
        context.Locations.Add(location);
        await context.SaveChangesAsync();
        return new LocationDto(location.Id, location.Name, location.Description, 0);
    }

    public async Task<LocationDto?> UpdateLocationAsync(int id, UpdateLocationRequest request)
    {
        var location = await context.Locations.Include(l => l.Parts).FirstOrDefaultAsync(l => l.Id == id);
        if (location is null) return null;
        location.Name = request.Name;
        location.Description = request.Description;
        await context.SaveChangesAsync();
        return new LocationDto(location.Id, location.Name, location.Description, location.Parts.Count);
    }

    public async Task<List<PartDto>> SearchPartsAsync(PartSearchRequest request)
    {
        var query = context.Parts
            .Include(p => p.Category)
            .Include(p => p.Vehicle)
            .Include(p => p.Location)
            .Include(p => p.Images)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.SearchTerm))
        {
            foreach (var term in request.SearchTerm.ToLower().Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries))
                query = query.Where(p =>
                p.Name.ToLower().Contains(term) ||
                p.PartNumber.ToLower().Contains(term) ||
                (p.Vehicle != null && (p.Vehicle.Make.ToLower().Contains(term) || p.Vehicle.Model.ToLower().Contains(term))));
        }

        if (!string.IsNullOrWhiteSpace(request.PartNumber))
            query = query.Where(p => p.PartNumber.ToLower().Contains(request.PartNumber.ToLower()));

        if (!string.IsNullOrWhiteSpace(request.VehicleMake))
            query = query.Where(p => p.Vehicle != null && p.Vehicle.Make.ToLower().Contains(request.VehicleMake.ToLower()));

        if (!string.IsNullOrWhiteSpace(request.VehicleModel))
            query = query.Where(p => p.Vehicle != null && p.Vehicle.Model.ToLower().Contains(request.VehicleModel.ToLower()));

        if (request.VehicleYear.HasValue)
            query = query.Where(p => p.Vehicle != null && p.Vehicle.Year == request.VehicleYear);

        if (request.CategoryId.HasValue)
            query = query.Where(p => p.CategoryId == request.CategoryId);

        if (!string.IsNullOrWhiteSpace(request.Condition))
            query = query.Where(p => p.Condition == request.Condition);

        if (request.LocationId.HasValue)
            query = query.Where(p => p.LocationId == request.LocationId);

        if (!string.IsNullOrWhiteSpace(request.Status))
            query = query.Where(p => p.Status == request.Status);

        var parts = await query.OrderByDescending(p => p.UpdatedAt).ToListAsync();
        return parts.Select(MapPart).ToList();
    }

    public async Task<PartDto?> GetPartAsync(int id)
    {
        var part = await context.Parts
            .Include(p => p.Category)
            .Include(p => p.Vehicle)
            .Include(p => p.Location)
            .Include(p => p.Images)
            .FirstOrDefaultAsync(p => p.Id == id);
        return part is null ? null : MapPart(part);
    }

    private async Task ValidatePartAsync(decimal cost, decimal price, int quantity, int warranty, int category, int location, int? vehicle)
    {
        if (cost < 0 || price < 0 || decimal.Round(cost, 2) != cost || decimal.Round(price, 2) != price)
            throw new InvalidOperationException("Prices must be non-negative amounts in whole cents.");
        if (quantity < 0 || warranty < 0)
            throw new InvalidOperationException("Quantity and warranty days cannot be negative.");
        if (!await context.Categories.AnyAsync(c => c.Id == category) ||
            !await context.Locations.AnyAsync(l => l.Id == location) ||
            (vehicle.HasValue && !await context.Vehicles.AnyAsync(v => v.Id == vehicle)))
            throw new InvalidOperationException("Select an existing category, location and source vehicle (if applicable).");
    }

    public async Task<PartDto> CreatePartAsync(CreatePartRequest request, int userId)
    {
        await ValidatePartAsync(request.CostPrice, request.SellingPrice, request.Quantity, request.WarrantyDays,
            request.CategoryId, request.LocationId, request.VehicleId);
        var part = new Part
        {
            PartNumber = request.PartNumber,
            Name = request.Name,
            Description = request.Description,
            CategoryId = request.CategoryId,
            VehicleId = request.VehicleId,
            LocationId = request.LocationId,
            Condition = request.Condition,
            CostPrice = request.CostPrice,
            SellingPrice = request.SellingPrice,
            Quantity = request.Quantity,
            Status = request.Quantity == 0 ? PartStatuses.Sold : PartStatuses.Available,
            WarrantyDays = request.WarrantyDays
        };

        if (request.ImageUrls?.Count > 0)
        {
            for (var i = 0; i < request.ImageUrls.Count; i++)
            {
                part.Images.Add(new PartImage
                {
                    ImageUrl = request.ImageUrls[i],
                    IsPrimary = i == 0
                });
            }
        }

        context.Parts.Add(part);

        context.StockMovements.Add(new StockMovement
        {
            Part = part,
            MovementType = MovementTypes.StockIn,
            Quantity = request.Quantity,
            Reference = part.PartNumber,
            Reason = "Initial stock",
            UserId = userId
        });
        await context.SaveChangesAsync();

        return (await GetPartAsync(part.Id))!;
    }

    public async Task<PartDto?> UpdatePartAsync(int id, UpdatePartRequest request, int userId)
    {
        await using var transaction = await context.Database.BeginTransactionAsync();
        var part = await context.Parts.FindAsync(id);
        if (part is null) return null;

        await ValidatePartAsync(request.CostPrice, request.SellingPrice, request.Quantity, request.WarrantyDays,
            request.CategoryId, request.LocationId, request.VehicleId);
        part.PartNumber = request.PartNumber;
        part.Name = request.Name;
        part.Description = request.Description;
        part.CategoryId = request.CategoryId;
        part.VehicleId = request.VehicleId;
        part.LocationId = request.LocationId;
        part.Condition = request.Condition;
        part.CostPrice = request.CostPrice;
        part.SellingPrice = request.SellingPrice;
        if (part.Quantity != request.Quantity)
            context.StockMovements.Add(new StockMovement
            {
                PartId = id, Quantity = request.Quantity - part.Quantity, Reference = part.PartNumber,
                MovementType = MovementTypes.Adjustment, Reason = "Inventory edit", UserId = userId
            });
        part.Quantity = request.Quantity;
        part.Status = request.Status;
        part.WarrantyDays = request.WarrantyDays;
        part.UpdatedAt = DateTime.UtcNow;
        await context.SaveChangesAsync();
        await transaction.CommitAsync();
        return await GetPartAsync(id);
    }

    public async Task<List<StockMovementDto>> GetStockMovementsAsync(int? partId = null)
    {
        var query = context.StockMovements
            .Include(s => s.Part)
            .Include(s => s.User)
            .AsQueryable();

        if (partId.HasValue)
            query = query.Where(s => s.PartId == partId);

        return await query.OrderByDescending(s => s.CreatedAt).Take(100)
            .Select(s => new StockMovementDto(s.Id, s.PartId, s.Part.Name, s.MovementType, s.Quantity,
                s.Reference, s.Reason, s.User.FirstName + " " + s.User.LastName, s.CreatedAt))
            .ToListAsync();
    }

    public async Task<StockMovementDto> CreateAdjustmentAsync(CreateStockAdjustmentRequest request, int userId)
    {
        await using var transaction = await context.Database.BeginTransactionAsync();
        if (request.Quantity == 0) throw new InvalidOperationException("Enter a non-zero stock change.");
        var part = await context.Parts.FindAsync(request.PartId)
            ?? throw new InvalidOperationException("Part not found.");

        part.Quantity += request.Quantity;
        if (part.Quantity < 0) throw new InvalidOperationException("Insufficient stock for adjustment.");
        part.UpdatedAt = DateTime.UtcNow;

        if (part.Quantity == 0 && part.Status == PartStatuses.Available)
            part.Status = PartStatuses.Sold;
        else if (part.Quantity > 0 && part.Status == PartStatuses.Sold)
            part.Status = PartStatuses.Available;

        var movement = new StockMovement
        {
            PartId = request.PartId,
            MovementType = MovementTypes.Adjustment,
            Quantity = request.Quantity,
            Reason = request.Reason,
            UserId = userId
        };
        context.StockMovements.Add(movement);
        await context.SaveChangesAsync();

        var user = await context.Users.FindAsync(userId);
        await transaction.CommitAsync();
        return new StockMovementDto(movement.Id, movement.PartId, part.Name, movement.MovementType,
            movement.Quantity, movement.Reference, movement.Reason,
            user!.FirstName + " " + user.LastName, movement.CreatedAt);
    }

    private static PartDto MapPart(Part p) => new(
        p.Id, p.PartNumber, p.Name, p.Description, p.CategoryId, p.Category.Name,
        p.VehicleId, p.Vehicle?.Make, p.Vehicle?.Model, p.Vehicle?.Year,
        p.LocationId, p.Location.Name, p.Condition, p.CostPrice, p.SellingPrice,
        p.Quantity, p.Status, p.WarrantyDays, p.CreatedAt, p.UpdatedAt,
        p.Images.Select(i => new PartImageDto(i.Id, i.ImageUrl, i.IsPrimary)).ToList());
}
