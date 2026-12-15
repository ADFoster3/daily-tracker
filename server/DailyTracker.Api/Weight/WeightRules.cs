using DailyTracker.Api.Entries;

namespace DailyTracker.Api.Weight;

public record WeightRequest(decimal? WeightKg);

public static class WeightRules
{
    public static Dictionary<string, string[]> Check(DateOnly date, WeightRequest request, DateOnly utcToday)
    {
        var errors = new Dictionary<string, string[]>();
        EntryRules.CheckDate(date, utcToday, errors);

        if (request.WeightKg is not (>= 20 and <= 400))
            errors["weightKg"] = ["Weight must be between 20 and 400 kg."];

        return errors;
    }
}
