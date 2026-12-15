using DailyTracker.Api.Entries;

namespace DailyTracker.Api.Weight;

// A person's weight on one day. Weighing in again the same day replaces it.
public class WeightEntry
{
    public required string UserId { get; init; }
    public DateOnly Date { get; init; }
    public decimal WeightKg { get; set; }
    public EntrySource Source { get; set; }
}
