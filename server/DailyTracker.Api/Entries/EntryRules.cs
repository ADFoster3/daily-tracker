namespace DailyTracker.Api.Entries;

// Rules shared by everything that is logged against a day.
public static class EntryRules
{
    // The last date anyone could call "today". The server can't see the phone's time zone, so this
    // is the date in the zone furthest ahead, 14 hours past UTC. A day that hasn't started
    // anywhere on Earth is refused. The app itself only offers today, by the phone's clock.
    public static DateOnly LatestDate(DateTime utcNow) => DateOnly.FromDateTime(utcNow.AddHours(14));

    // Any past day is allowed, so late entries and corrections always work.
    public static void CheckDate(DateOnly? date, DateOnly latest, Dictionary<string, string[]> errors)
    {
        if (date is null)
            errors["date"] = ["Date is required."];
        else if (date > latest)
            errors["date"] = ["Date can't be in the future."];
    }
}
