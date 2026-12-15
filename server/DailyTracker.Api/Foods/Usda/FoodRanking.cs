namespace DailyTracker.Api.Foods.Usda;

// Puts the plain version of a food first: "Egg, whole, raw" before "Egg, Benedict".
// USDA's own order treats those two the same.
public static class FoodRanking
{
    private static readonly HashSet<string> Plain = ["raw", "nfs", "whole", "plain", "cooked", "white"]; // nfs: "not further specified"
    private static readonly HashSet<string> Unusual = ["dehydrated", "dried", "powder", "ingredient", "human", "malted"];
    private static readonly HashSet<string> Baby = ["baby", "babyfood", "toddler", "infant"];

    // OrderBy keeps USDA's order for foods that score the same.
    public static List<UsdaSearchFood> Sort(List<UsdaSearchFood> foods, List<string> query) =>
        foods.OrderByDescending(food => Score(food, query)).ToList();

    private static int Score(UsdaSearchFood food, List<string> query)
    {
        var wanted = query.Select(SearchText.Singular).ToList();
        var words = SplitWords(food.Description ?? "");
        // USDA names go from general to specific: "Egg, whole, raw". The first part says what it is.
        var first = SplitWords((food.Description ?? "").Split(',')[0]);

        var score = 0;
        if (wanted.All(w => first.Any(f => f.StartsWith(w)))) score += 50;
        if (first.Count == wanted.Count && wanted.All(w => first.Any(f => f.StartsWith(w)))) score += 40;
        if (words.Count > 0 && words[0].StartsWith(wanted[0])) score += 20;
        score += 40 * wanted.Count(words.Contains) / wanted.Count; // whole words, not just the start

        // Whole parts only, so "Egg, whole" counts and "Pizza, whole wheat crust" doesn't.
        var parts = (food.Description ?? "").ToLowerInvariant().Split(',', StringSplitOptions.TrimEntries);
        score += 8 * Math.Min(2, parts.Count(Plain.Contains));
        if (food.DataType == "Survey (FNDDS)") score += 6; // these come with everyday portion sizes
        score -= 2 * words.Count;

        // Unless that's what was asked for.
        if (words.Any(Unusual.Contains) && !wanted.Any(Unusual.Contains)) score -= 25;
        if (words.Any(Baby.Contains) && !wanted.Any(Baby.Contains)) score -= 100;
        return score;
    }

    private static List<string> SplitWords(string text) => text.ToLowerInvariant()
        .Split([' ', ',', '(', ')', '/', '-', '%'], StringSplitOptions.RemoveEmptyEntries)
        .Select(SearchText.Singular).ToList();
}
