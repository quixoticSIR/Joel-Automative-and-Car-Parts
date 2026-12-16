namespace CarParts.Domain.Constants;

public static class UserRoles
{
    public const string Admin = "Admin";
    public const string Sales = "Sales";
}

public static class PartConditions
{
    public const string Good = "Good";
    public const string Fair = "Fair";
    public const string Poor = "Poor";
}

public static class PartStatuses
{
    public const string Available = "Available";
    public const string Reserved = "Reserved";
    public const string Sold = "Sold";
    public const string Returned = "Returned";
    public const string Damaged = "Damaged";
}

public static class VehicleStatuses
{
    public const string Dismantling = "Dismantling";
    public const string Completed = "Completed";
}

public static class CarInventoryStatuses
{
    public const string Available = "Available";
    public const string Sold = "Sold";
}

public static class QuoteStatuses
{
    public const string Open = "Open";
    public const string Converted = "Converted";
    public const string Cancelled = "Cancelled";
}

public static class MovementTypes
{
    public const string StockIn = "Stock In";
    public const string Sale = "Sale";
    public const string Adjustment = "Adjustment";
    public const string Return = "Return";
}

public static class SaleStatuses
{
    public const string Completed = "Completed";
    public const string Cancelled = "Cancelled";
}

public static class InvoiceStatuses
{
    public const string Unpaid = "Unpaid";
    public const string PartiallyPaid = "Partially Paid";
    public const string Paid = "Paid";
    public const string Cancelled = "Cancelled";
}

public static class PaymentMethods
{
    public const string Cash = "Cash";
    public const string Card = "Card";
    public const string Eft = "EFT";
}

public static class PaymentStatuses
{
    public const string Completed = "Completed";
    public const string Pending = "Pending";
    public const string Failed = "Failed";
}

public static class ReturnStatuses
{
    public const string Pending = "Pending";
    public const string Approved = "Approved";
    public const string Rejected = "Rejected";
}
