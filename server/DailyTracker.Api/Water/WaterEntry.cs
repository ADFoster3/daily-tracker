using DailyTracker.Api.Entries;

namespace DailyTracker.Api.Water;

// One drink. A day can have many.
public class WaterEntry
{
    public required string UserId { get; init; }

    // Made up by the phone, not the database, so sending the same drink twice can't count it twice.
    public Guid Id { get; init; }

    // The day it counts toward, by the phone's calendar.
    public DateOnly Date { get; set; }
    public int AmountMl { get; set; }
    public EntrySource Source { get; set; }

    // The moment it was added, used to list a day's drinks in order.
    public DateTimeOffset LoggedAt { get; set; }
}
