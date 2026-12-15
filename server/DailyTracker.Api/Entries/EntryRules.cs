namespace DailyTracker.Api.Entries;

// Rules shared by everything that is logged against a day.
public static class EntryRules
{
    // Any past day is allowed, so late entries and corrections always work.
    // Tomorrow is allowed too: the server runs on UTC, and somewhere it is already the next day.
    public static void CheckDate(DateOnly? date, DateOnly utcToday, Dictionary<string, string[]> errors)
    {
        if (date is null)
            errors["date"] = ["Date is required."];
        else if (date > utcToday.AddDays(1))
            errors["date"] = ["Date can't be in the future."];
    }
}
