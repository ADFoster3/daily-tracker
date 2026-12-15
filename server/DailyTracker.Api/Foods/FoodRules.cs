using System.Text.RegularExpressions;
using DailyTracker.Api.Entries;

namespace DailyTracker.Api.Foods;

public record FoodRequest(
    string? Name, string? Brand, decimal? ServingGrams,
    decimal? Kcal, decimal? ProteinG, decimal? FatG, decimal? CarbsG,
    bool KcalEstimated, List<Portion>? Portions, bool Favorite);

public record FoodEntryRequest(
    DateOnly? Date, Meal? Meal, string? FoodId, decimal? Quantity, string? Unit,
    decimal? Kcal, decimal? ProteinG, decimal? FatG, decimal? CarbsG, DateTimeOffset? LoggedAt);

public static partial class FoodRules
{
    public static Dictionary<string, string[]> Check(string id, FoodRequest request)
    {
        var errors = new Dictionary<string, string[]>();

        if (!FoodId().IsMatch(id))
            errors["id"] = ["This isn't a food id."];
        CheckText(request.Name, "name", 300, errors);
        if (request.Brand?.Length > 100)
            errors["brand"] = ["Brand can't be longer than 100 characters."];
        if (request.ServingGrams is <= 0 or > 5000)
            errors["servingGrams"] = ["Serving must weigh more than 0 and at most 5000 g."];
        CheckNutrition(request.Kcal, request.ProteinG, request.FatG, request.CarbsG, errors);

        var portions = request.Portions ?? [];
        if (portions.Count > 50 || portions.Any(p =>
                p is null || string.IsNullOrWhiteSpace(p.Name) || p.Name.Length > 100 || p.Grams is <= 0 or > 5000))
            errors["portions"] = ["Each portion needs a name and a weight of at most 5000 g, and 50 is the most."];

        return errors;
    }

    // "latest" is the last date allowed. See EntryRules.
    public static Dictionary<string, string[]> Check(FoodEntryRequest request, DateOnly latest)
    {
        var errors = new Dictionary<string, string[]>();
        EntryRules.CheckDate(request.Date, latest, errors);

        if (request.Meal is null)
            errors["meal"] = ["Meal is required."];
        CheckText(request.FoodId, "foodId", 60, errors);
        CheckText(request.Unit, "unit", 100, errors);
        if (request.Quantity is not (> 0 and <= 10000))
            errors["quantity"] = ["Amount must be more than 0 and at most 10000."];
        CheckNutrition(request.Kcal, request.ProteinG, request.FatG, request.CarbsG, errors);
        if (request.LoggedAt is null)
            errors["loggedAt"] = ["Time is required."];

        return errors;
    }

    private static void CheckText(string? text, string field, int longest, Dictionary<string, string[]> errors)
    {
        if (string.IsNullOrWhiteSpace(text) || text.Length > longest)
            errors[field] = [$"This is required, and can't be longer than {longest} characters."];
    }

    // Generous limits, only there to catch mistakes. Anything missing fails too.
    private static void CheckNutrition(
        decimal? kcal, decimal? proteinG, decimal? fatG, decimal? carbsG, Dictionary<string, string[]> errors)
    {
        if (kcal is not (>= 0 and <= 10000))
            errors["kcal"] = ["Calories must be between 0 and 10000."];
        foreach (var (field, grams) in new[] { ("proteinG", proteinG), ("fatG", fatG), ("carbsG", carbsG) })
            if (grams is not (>= 0 and <= 2000))
                errors[field] = ["Must be between 0 and 2000 g."];
    }

    // .NET writes the matching code for this pattern when the app is built.
    [GeneratedRegex(@"^(usda-[0-9]{1,10}|own-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12})\z")]
    private static partial Regex FoodId();
}
