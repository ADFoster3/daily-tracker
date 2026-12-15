using DailyTracker.Api.Entries;

namespace DailyTracker.Api.Foods;

public enum Meal { Breakfast, Lunch, Dinner, Snack }

// One food eaten at one meal.
public class FoodEntry
{
    public required string UserId { get; init; }
    public Guid Id { get; init; } // made up by the phone, like a water entry's
    public DateOnly Date { get; set; }
    public Meal Meal { get; set; }
    public required string FoodId { get; set; }

    // What was entered, such as 2 and "egg", or 150 and "g".
    public decimal Quantity { get; set; }
    public required string Unit { get; set; }

    // The numbers as logged. Correcting a food later changes new entries, not your history.
    public decimal Kcal { get; set; }
    public decimal ProteinG { get; set; }
    public decimal FatG { get; set; }
    public decimal CarbsG { get; set; }

    public EntrySource Source { get; set; }
    public DateTimeOffset LoggedAt { get; set; }
}
