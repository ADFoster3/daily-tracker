using DailyTracker.Api.Entries;

namespace DailyTracker.Api.Water;

public record WaterRequest(DateOnly? Date, int? AmountMl, DateTimeOffset? LoggedAt);

public static class WaterRules
{
    public static Dictionary<string, string[]> Check(WaterRequest request, DateOnly utcToday)
    {
        var errors = new Dictionary<string, string[]>();
        EntryRules.CheckDate(request.Date, utcToday, errors);

        if (request.AmountMl is not (>= 1 and <= 4000))
            errors["amountMl"] = ["Amount must be between 1 and 4000 ml."];

        if (request.LoggedAt is null)
            errors["loggedAt"] = ["Time is required."];

        return errors;
    }
}
