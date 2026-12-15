using System.Globalization;
using System.Text.RegularExpressions;

namespace DailyTracker.Api.Foods.Usda;

// Turns USDA's descriptions of a food into ours.
public static partial class UsdaMapper
{
    // USDA's numbers for each nutrient. Newer basic foods give calories as 2048 or 2047 instead of 1008.
    private const int Protein = 1003, Fat = 1004, Carbs = 1005;
    private static readonly int[] Calories = [1008, 2048, 2047];

    public static FoodResponse? ToFood(UsdaSearchFood food)
    {
        var nutrients = Lookup((food.FoodNutrients ?? []).Select(n => (n.NutrientId, n.Value)));
        var portions = (food.FoodMeasures ?? []).Select(m => ToPortion(m.DisseminationText, 1, m.GramWeight))
            .Append(LabelServing(food.ServingSize, food.ServingSizeUnit, food.HouseholdServingFullText));
        return Build(food.FdcId, food.Description, food.BrandName ?? food.BrandOwner, nutrients, portions);
    }

    public static FoodResponse? ToFood(UsdaDetails? food)
    {
        if (food is null)
            return null;
        var nutrients = Lookup((food.FoodNutrients ?? []).Select(n => (n.Nutrient?.Id ?? 0, n.Amount)));
        var portions = (food.FoodPortions ?? []).Select(p => ToPortion(PortionText(p), p.Amount ?? 1, p.GramWeight))
            .Append(LabelServing(food.ServingSize, food.ServingSizeUnit, food.HouseholdServingFullText));
        return Build(food.FdcId, food.Description, food.BrandName ?? food.BrandOwner, nutrients, portions);
    }

    private static Dictionary<int, decimal> Lookup(IEnumerable<(int Id, decimal? Amount)> nutrients) => nutrients
        .Where(n => n.Amount >= 0)
        .DistinctBy(n => n.Id)
        .ToDictionary(n => n.Id, n => n.Amount!.Value);

    private static FoodResponse? Build(
        int id, string? name, string? brand, Dictionary<int, decimal> nutrients, IEnumerable<Portion?> portions)
    {
        // Without all three we would have to guess, so the food is left out.
        if (string.IsNullOrWhiteSpace(name)
            || !nutrients.TryGetValue(Protein, out var protein)
            || !nutrients.TryGetValue(Fat, out var fat)
            || !nutrients.TryGetValue(Carbs, out var carbs))
            return null;

        var listed = Calories.Where(nutrients.ContainsKey).Select(n => (decimal?)nutrients[n]).FirstOrDefault();
        return new FoodResponse(
            $"usda-{id}", TidyName(name), TidyBrand(brand),
            100, // USDA's numbers are always for 100 g, or 100 ml for drinks
            Round(listed ?? EstimateKcal(protein, fat, carbs)), Round(protein), Round(fat), Round(carbs),
            KcalEstimated: listed is null,
            portions.OfType<Portion>().DistinctBy(p => p.Name).Take(50).ToList(),
            Favorite: false);
    }

    // The standard rule of thumb: 4 calories per gram of protein or carbs, and 9 per gram of fat.
    public static decimal EstimateKcal(decimal proteinG, decimal fatG, decimal carbsG) =>
        proteinG * 4 + fatG * 9 + carbsG * 4;

    private static decimal Round(decimal value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);

    private static string? PortionText(UsdaPortion portion) =>
        portion.PortionDescription
        ?? string.Join(' ', new[] { portion.MeasureUnit?.Name, portion.Modifier }
            .Where(part => !string.IsNullOrWhiteSpace(part) && part != "undetermined"));

    // "1 egg" weighing 34 g becomes "egg" = 34 g, so the amount can be any number of eggs.
    private static Portion? ToPortion(string? text, decimal amount, decimal? grams)
    {
        text = text?.Trim().ToLowerInvariant();
        if (string.IsNullOrEmpty(text) || grams is not > 0 || amount <= 0)
            return null;

        var counted = LeadingCount().Match(text);
        if (counted.Success)
        {
            amount *= ParseCount(counted.Groups["count"].Value);
            text = counted.Groups["rest"].Value.Trim();
        }

        // "ns as to size" and "nfs" are USDA's shorthand for "not specified".
        text = text.Replace(", ns as to size", "").Replace(", nfs", "");

        // These are notes for researchers rather than amounts anyone would pick.
        // Weights are skipped because the app always offers grams and ounces itself.
        if (amount <= 0 || text is "" or "racc" or "surface inch" || text.StartsWith("quantity not specified")
            || text.StartsWith("guideline amount") || Weight().IsMatch(text))
            return null;
        return Checked(text == "serving" ? "label serving" : text, grams.Value / amount);
    }

    // The serving on a package, such as 60 g and "1 BAR".
    private static Portion? LabelServing(decimal? size, string? unit, string? household)
    {
        // The unit is sometimes nonsense, like IU, and then the size can't be trusted.
        // Drinks are in ml, and their numbers are per 100 ml, so ml can stand in for grams.
        if (size is not > 0 || unit?.ToLowerInvariant() is not ("g" or "grm" or "ml" or "mlt"))
            return null;

        // "1 cup (240mL)" and "1 bar | null" keep only the first part.
        var text = household?.Split('(', '|')[0].Trim().ToLowerInvariant() ?? "";
        var counted = LeadingCount().Match(text);
        return counted.Success && PlainWords().IsMatch(counted.Groups["rest"].Value)
            ? ToPortion(text, 1, size) ?? Checked("label serving", size.Value)
            : Checked("label serving", size.Value);
    }

    private static Portion? Checked(string name, decimal grams) =>
        name.Length <= 100 && Round(grams) is > 0 and <= 5000 ? new Portion(name, Round(grams)) : null;

    // Reads "2", "0.5", "1/3" and "1 1/2". Anything else counts as 0 and is skipped.
    private static decimal ParseCount(string text)
    {
        decimal total = 0;
        foreach (var part in text.Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            var pieces = part.Split('/');
            if (!decimal.TryParse(pieces[0], NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var top))
                return 0;
            var bottom = 1m;
            if (pieces.Length == 2 && (!decimal.TryParse(pieces[1], NumberStyles.None, CultureInfo.InvariantCulture, out bottom) || bottom == 0))
                return 0;
            total += top / bottom;
        }
        return total;
    }

    // "BIRTHDAY CAKE PROTEIN BAR, BIRTHDAY CAKE" becomes "Birthday Cake Protein Bar".
    private static string TidyName(string name)
    {
        var parts = new List<string>();
        foreach (var part in name.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries))
            if (!IsShouting(name) || !string.Join(", ", parts).Contains(part, StringComparison.OrdinalIgnoreCase))
                parts.Add(part);
        var tidy = Calm(string.Join(", ", parts));
        return tidy.Length <= 300 ? tidy : tidy[..300];
    }

    private static string? TidyBrand(string? brand)
    {
        if (string.IsNullOrWhiteSpace(brand))
            return null;
        var tidy = Calm(brand.Trim());
        return tidy.Length <= 100 ? tidy : tidy[..100];
    }

    private static bool IsShouting(string text) => !text.Any(char.IsLower);

    private static string Calm(string text) =>
        IsShouting(text) ? CultureInfo.InvariantCulture.TextInfo.ToTitleCase(text.ToLowerInvariant()) : text;

    [GeneratedRegex(@"^(?<count>\d+ \d+/\d+|\d+/\d+|\d*\.?\d+)\s+(?<rest>.+)$")]
    private static partial Regex LeadingCount();

    [GeneratedRegex(@"^(g|grm|grams?|oz|onz|oza|ounces?|lb|ml|mlt)\b")]
    private static partial Regex Weight();

    [GeneratedRegex(@"^[a-z][a-z -]*$")]
    private static partial Regex PlainWords();
}
