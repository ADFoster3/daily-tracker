using System.Net;
using Microsoft.Extensions.Caching.Memory;

namespace DailyTracker.Api.Foods.Usda;

public record FoodSearchResponse(List<FoodResponse> Basic, List<FoodResponse> Branded);

// Talks to USDA FoodData Central. Only the server does this, so the key never reaches the phone.
public class UsdaClient(HttpClient http, IMemoryCache cache)
{
    private static readonly string[] BasicTypes = ["Foundation", "SR Legacy", "Survey (FNDDS)"];

    public async Task<FoodSearchResponse> Search(string text, CancellationToken cancel)
    {
        var words = SearchText.Words(text);
        if (words.Count == 0)
            return new([], []);

        // Remembered for an hour, so typing, deleting and retyping doesn't ask USDA again.
        // This is public food data, the same for everyone.
        var key = "usda-search:" + string.Join(' ', words);
        if (cache.TryGetValue(key, out FoodSearchResponse? saved))
            return saved!;

        // Both at once, so the wait is only as long as the slower one.
        var basic = Ask(words, BasicTypes, 200, cancel);
        var branded = Ask(words, ["Branded"], 50, cancel);
        await Task.WhenAll(basic, branded);

        var result = new FoodSearchResponse(
            Usable(FoodRanking.Sort(await basic, words)).Take(25).ToList(),
            Usable(await branded).Take(20).ToList());
        cache.Set(key, result, TimeSpan.FromHours(1));
        return result;
    }

    // One food with all its portion sizes, or null if USDA doesn't have it or lists no nutrition.
    public async Task<FoodResponse?> Find(int id, CancellationToken cancel)
    {
        var key = $"usda-food:{id}";
        if (cache.TryGetValue(key, out FoodResponse? saved))
            return saved;

        using var response = await http.GetAsync($"food/{id}", cancel);
        if (response.StatusCode == HttpStatusCode.NotFound)
            return null;
        response.EnsureSuccessStatusCode();

        var food = UsdaMapper.ToFood(await response.Content.ReadFromJsonAsync<UsdaDetails>(cancel));
        if (food is not null)
            cache.Set(key, food, TimeSpan.FromHours(1));
        return food;
    }

    private async Task<List<UsdaSearchFood>> Ask(
        List<string> words, string[] types, int count, CancellationToken cancel)
    {
        // (egg OR egg*) finds whole words and words that start this way. Asking for both matters:
        // with egg* alone, USDA stops ranking by relevance and sorts alphabetically.
        var query = string.Join(' ', words.Select(word => $"({word} OR {word}*)"));
        using var response = await http.PostAsJsonAsync(
            "foods/search", new { query, dataType = types, pageSize = count, requireAllWords = true }, cancel);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<UsdaSearch>(cancel))?.Foods ?? [];
    }

    // Drops foods without usable numbers, and repeats: brands often list the same product many times.
    private static IEnumerable<FoodResponse> Usable(IEnumerable<UsdaSearchFood> foods) => foods
        .Select(UsdaMapper.ToFood)
        .OfType<FoodResponse>()
        .DistinctBy(food => $"{food.Name}|{food.Brand}".ToLowerInvariant());
}
