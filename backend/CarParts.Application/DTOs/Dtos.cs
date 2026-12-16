namespace CarParts.Application.DTOs;

public record LoginRequest(string Username, string Password);
public record LoginResponse(string Token, UserDto User);
public record UserDto(int Id, string FirstName, string LastName, string Username, string Role, bool IsActive);
public record CreateUserRequest(string FirstName, string LastName, string Username, string Password, string Role);
public record UpdateUserRequest(string FirstName, string LastName, string Role, bool IsActive);

public record CustomerDto(int Id, string FirstName, string LastName, string Phone, string? Email, string? Address, DateTime CreatedAt);
public record CreateCustomerRequest(string FirstName, string LastName, string Phone, string? Email, string? Address);
public record UpdateCustomerRequest(string FirstName, string LastName, string Phone, string? Email, string? Address);

public record VehicleDto(int Id, string Make, string Model, int Year, string VIN, string RegistrationNumber,
    string EngineNumber, string EngineType, string Transmission, string Colour, string Status, DateTime CreatedAt, int PartCount);
public record CarInventoryDto(int Id, string Make, string Model, int Year, string VIN, string RegistrationNumber,
    string EngineNumber, string EngineType, string Transmission, string Colour, string Condition, string? Description,
    decimal CostPrice, decimal SellingPrice, string Status, DateTime CreatedAt, DateTime UpdatedAt);
public record CreateCarRequest(string Make, string Model, int Year, string VIN, string RegistrationNumber,
    string EngineNumber, string EngineType, string Transmission, string Colour, string Condition, string? Description,
    decimal CostPrice, decimal SellingPrice);
public record UpdateCarRequest(string Make, string Model, int Year, string VIN, string RegistrationNumber,
    string EngineNumber, string EngineType, string Transmission, string Colour, string Condition, string? Description,
    decimal CostPrice, decimal SellingPrice);
public record CreateVehicleRequest(string Make, string Model, int Year, string VIN, string RegistrationNumber,
    string EngineNumber, string EngineType, string Transmission, string Colour, string Status);
public record UpdateVehicleRequest(string Make, string Model, int Year, string VIN, string RegistrationNumber,
    string EngineNumber, string EngineType, string Transmission, string Colour, string Status);

public record CategoryDto(int Id, string Name, string? Description, bool IsActive, int PartCount);
public record CreateCategoryRequest(string Name, string? Description);
public record UpdateCategoryRequest(string Name, string? Description, bool IsActive);

public record LocationDto(int Id, string Name, string? Description, int PartCount);
public record CreateLocationRequest(string Name, string? Description);
public record UpdateLocationRequest(string Name, string? Description);

public record PartImageDto(int Id, string ImageUrl, bool IsPrimary);
public record PartDto(int Id, string PartNumber, string Name, string? Description, int CategoryId, string CategoryName,
    int? VehicleId, string? VehicleMake, string? VehicleModel, int? VehicleYear, int LocationId, string LocationName,
    string Condition, decimal CostPrice, decimal SellingPrice, int Quantity, string Status, int WarrantyDays,
    DateTime CreatedAt, DateTime UpdatedAt, List<PartImageDto> Images);
public record CreatePartRequest(string PartNumber, string Name, string? Description, int CategoryId, int? VehicleId,
    int LocationId, string Condition, decimal CostPrice, decimal SellingPrice, int Quantity, int WarrantyDays,
    List<string>? ImageUrls);
public record UpdatePartRequest(string PartNumber, string Name, string? Description, int CategoryId, int? VehicleId,
    int LocationId, string Condition, decimal CostPrice, decimal SellingPrice, int Quantity, string Status, int WarrantyDays);
public record PartSearchRequest(string? SearchTerm, string? PartNumber, string? VehicleMake, string? VehicleModel,
    int? VehicleYear, int? CategoryId, string? Condition, int? LocationId, string? Status);

public record StockMovementDto(int Id, int PartId, string PartName, string MovementType, int Quantity,
    string? Reference, string? Reason, string UserName, DateTime CreatedAt);
public record CreateStockAdjustmentRequest(int PartId, int Quantity, string Reason);

public record SaleItemRequest(int PartId, int Quantity, decimal? UnitPrice, decimal Discount);
public record CarSaleItemRequest(int CarInventoryId, decimal Discount);
public record CreateSaleRequest(int? CustomerId, decimal Discount, string PaymentMethod, List<SaleItemRequest> Items,
    List<CarSaleItemRequest>? Cars = null);
public record SaleItemDto(int Id, int PartId, string PartName, int Quantity, decimal UnitPrice, decimal Discount, decimal TotalPrice);
public record CarSaleItemDto(int Id, int CarInventoryId, string Make, string Model, int Year, string VIN,
    decimal UnitPrice, decimal Discount, decimal TotalPrice);
public record QuoteItemDto(int Id, string ItemType, int? PartId, int? CarInventoryId, string Description,
    string? Details, int Quantity, decimal UnitPrice, decimal Discount, decimal TotalPrice);
public record QuoteDto(int Id, string QuoteNumber, int CustomerId, string CustomerName, string? CustomerAddress,
    DateTime CreatedAt, decimal SubTotal, decimal Discount, decimal TaxAmount, decimal TotalAmount, string Status,
    int? ConvertedSaleId, List<QuoteItemDto> Items);
public record CreateQuoteRequest(int CustomerId, decimal Discount, List<SaleItemRequest> Items, List<CarSaleItemRequest> Cars);
public record ConvertQuoteRequest(string PaymentMethod, Guid AttemptId);
public record SaleDto(int Id, string SaleNumber, int? CustomerId, string? CustomerName, string UserName,
    DateTime SaleDate, decimal SubTotal, decimal Discount, decimal TotalAmount, string PaymentMethod, string Status,
    List<SaleItemDto> Items, string? InvoiceNumber, int? InvoiceId, List<CarSaleItemDto> Cars);

public record InvoiceDto(int Id, string InvoiceNumber, int SaleId, string SaleNumber, int? CustomerId,
    string? CustomerName, string? CustomerAddress, DateTime InvoiceDate, DateTime? DueDate, decimal SubTotal, decimal Discount,
    decimal TaxAmount, decimal TotalAmount, string Status, decimal AmountPaid, List<SaleItemDto> Items, List<string> PaymentMethods,
    List<CarSaleItemDto> Cars);
public record CreatePaymentRequest(int InvoiceId, decimal Amount, string PaymentMethod, string? Reference);

public record PaymentDto(int Id, int InvoiceId, string InvoiceNumber, decimal Amount, string PaymentMethod,
    DateTime PaymentDate, string? Reference, string Status, string ReceivedByName);

public record CreateReturnRequest(int SaleItemId, string Reason, decimal RefundAmount, string? Notes, bool IsDamaged);
public record ReturnDto(int Id, int SaleId, string SaleNumber, int SaleItemId, string PartName, string Reason,
    DateTime ReturnDate, decimal RefundAmount, string Status, string? Notes, string ProcessedByName);

public record DashboardDto(
    InventoryStats Inventory,
    SalesStats Sales,
    FinancialStats Financial,
    List<SaleDto> RecentSales,
    List<PartDto> RecentParts,
    List<StockMovementDto> RecentMovements,
    List<ReturnDto> RecentReturns);

public record InventoryStats(int TotalParts, int AvailableParts, int SoldParts, int ReservedParts,
    int DamagedParts, int LowStockParts, int TotalCars, int AvailableCars, int SoldCars);
public record SalesStats(decimal TodaySales, decimal WeeklySales, decimal MonthlySales, int TransactionCount);
public record FinancialStats(decimal TotalRevenue, decimal CostOfGoods, decimal EstimatedProfit);
