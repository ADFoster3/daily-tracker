using System.Net;
using System.Text;
using DailyTracker.Api.Foods;
using DailyTracker.Api.Foods.Usda;
using Microsoft.Extensions.Caching.Memory;

namespace DailyTracker.Api.Tests;

public class UsdaTests
{
    private static UsdaSearchFood Found(string name, string type = "Survey (FNDDS)") =>
        new(1, name, type, null, null, null, null, null, Macros(10, 5, 20, 165), null);

    private static List<UsdaSearchNutrient> Macros(decimal protein, decimal fat, decimal carbs, decimal? kcal) =>
        [new(1003, protein), new(1004, fat), new(1005, carbs), new(1008, kcal)];

    private static UsdaSearchFood Branded(decimal? size, string? unit, string? household) =>
        Found("Bar", "Branded") with { ServingSize = size, ServingSizeUnit = unit, HouseholdServingFullText = household };

    [Theory]
    [InlineData("Egg (white)", "egg white")]
    [InlineData("\"eggs\" AND /x: 2%", "eggs 2")]
    [InlineData("Ben & Jerry's", "ben jerry")]
    [InlineData("half and half", "half")]
    [InlineData("m&m", "m")]
    [InlineData(" ?! ", "")]
    public void Punctuation_never_reaches_USDA(string typed, string words)
    {
        Assert.Equal(words, string.Join(' ', SearchText.Words(typed)));
    }

    [Theory]
    [InlineData("egg", "Egg, whole, raw")]
    [InlineData("eggs", "Egg, whole, raw")]
    [InlineData("banana", "Banana, raw")]
    [InlineData("ban", "Banana, raw")]
    [InlineData("baby banana", "Babyfood, banana, strained")]
    [InlineData("milk", "Milk, whole")]
    [InlineData("rice", "Rice, cooked, NFS")]
    [InlineData("pizza", "Pizza, cheese")]
    public void The_plain_food_comes_first(string query, string expected)
    {
        var foods = new[]
        {
            "Egg, Benedict", "Egg roll, meatless", "Bagels, egg", "Egg, whole, raw", "Egg, whole, dried",
            "Babyfood, banana, strained", "Bananas, dehydrated, or banana powder", "Banana chips", "Banana, raw",
            "Crackers, milk", "Milk, human", "Almond milk, sweetened", "Milk, whole",
            "Dirty rice", "Rice dressing", "Rice, cooked, NFS", "Beans and white rice",
            "Pizza, cheese, whole wheat thick crust", "Pizza, cheese",
        }.Select(name => Found(name)).ToList();

        Assert.Equal(expected, FoodRanking.Sort(foods, SearchText.Words(query))[0].Description);
    }

    [Fact]
    public void Calories_come_from_whichever_number_USDA_gives()
    {
        Assert.Equal(165, UsdaMapper.ToFood(Found("Bar"))!.Kcal);

        var newer = UsdaMapper.ToFood(Found("Apple") with
        { FoodNutrients = [new(1003, 0.15m), new(1004, 0.16m), new(1005, 15.7m), new(2047, 64.7m), new(2048, 58.2m)] })!;
        Assert.Equal((58.2m, false), (newer.Kcal, newer.KcalEstimated));
    }

    [Fact]
    public void Missing_calories_are_worked_out_and_marked()
    {
        // USDA's real numbers for Chobani plain low-fat yogurt, which has no calories listed.
        var yogurt = UsdaMapper.ToFood(Found("Yogurt") with { FoodNutrients = Macros(9.44m, 1.94m, 3.89m, null) })!;
        Assert.Equal((70.78m, true), (yogurt.Kcal, yogurt.KcalEstimated));
    }

    [Fact]
    public void A_food_missing_protein_fat_or_carbs_is_left_out()
    {
        Assert.Null(UsdaMapper.ToFood(Found("Brie") with { FoodNutrients = [new(1003, 21), new(1004, 21)] }));
        Assert.Null(UsdaMapper.ToFood(Found("Mystery") with { FoodNutrients = null }));
    }

    [Theory]
    [InlineData(60, "g", "1 BAR", "bar", 60)]
    [InlineData(60, "GRM", "1 bar (60g)", "bar", 60)]
    [InlineData(60, "g", "1 bar | null", "bar", 60)]
    [InlineData(32, "GRM", "7 pieces", "pieces", 4.57)]
    [InlineData(117, "g", "2/3 cup", "cup", 175.5)]
    [InlineData(30, "ml", "2 Tbsp", "tbsp", 15)]
    [InlineData(99, "g", "3.5 ONZ", "label serving", 99)]
    [InlineData(117, "g", "4 OZA", "label serving", 117)]
    [InlineData(29, "g", "0.5 \"\" SLICE, 1 COOKIE", "label serving", 29)]
    [InlineData(180, "g", null, "label serving", 180)]
    [InlineData(40, "g", "0 bars", "label serving", 40)]
    [InlineData(40, "g", "1/0 bar", "label serving", 40)]
    public void Package_servings_are_understood(decimal size, string unit, string? household, string name, decimal grams)
    {
        Assert.Equal([new Portion(name, Math.Round(grams, 2))], UsdaMapper.ToFood(Branded(size, unit, household))!.Portions);
    }

    [Fact]
    public void A_serving_in_a_nonsense_unit_is_ignored()
    {
        Assert.Empty(UsdaMapper.ToFood(Branded(39.1m, "IU", "1 bar"))!.Portions);
    }

    [Fact]
    public void Portions_of_basic_foods_are_tidied()
    {
        // The real portions of USDA's "egg white", "hard-boiled egg" and "chicken breast".
        var food = UsdaMapper.ToFood(new UsdaDetails(747997, "Egg white", null, null, null, null, null,
            [new(new(1003), 10.7m), new(new(1004), 0), new(new(1005), 2.36m), new(new(1008), 55)],
            [
                new(1, new("egg"), "white", null, 34),
                new(1, new("RACC"), null, null, 50),
                new(1, new("undetermined"), "cup, chopped", null, 136),
                new(null, new("undetermined"), "64696", "1 breast", 120),
                new(null, new("undetermined"), "90000", "Quantity not specified", 120),
                new(null, new("undetermined"), "40040", "1 oz, cooked", 28.35m),
                new(0.5m, new("undetermined"), "fillet", null, 100),
                new(null, null, "63001", "1 small breast, NS as to size", 110),
                new(null, null, "63002", "Guideline amount per sandwich", 32),
            ]))!;

        Assert.Equal("usda-747997", food.Id);
        Assert.Equal([new("egg white", 34), new("cup, chopped", 136), new("breast", 120), new("fillet", 200), new("small breast", 110)], food.Portions);
    }

    [Fact]
    public void Shouted_names_are_calmed_down()
    {
        var bar = UsdaMapper.ToFood(Found("BIRTHDAY CAKE PROTEIN BAR, BIRTHDAY CAKE") with { BrandName = "QUEST" })!;
        Assert.Equal(("Birthday Cake Protein Bar", "Quest"), (bar.Name, bar.Brand));
        Assert.Equal("Egg, whole, raw", UsdaMapper.ToFood(Found("Egg, whole, raw"))!.Name);
    }

    // A pretend USDA that counts how often it is asked.
    private class PretendUsda(HttpStatusCode status, string answer) : HttpMessageHandler
    {
        public List<string> Asked { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancel)
        {
            lock (Asked) Asked.Add(request.Content?.ReadAsStringAsync(cancel).Result ?? "");
            await Task.Yield();
            return new(status) { Content = new StringContent(answer, Encoding.UTF8, "application/json") };
        }
    }

    private static UsdaClient Client(PretendUsda usda) =>
        new(new HttpClient(usda) { BaseAddress = new("https://usda.test/") }, new MemoryCache(new MemoryCacheOptions()));

    [Fact]
    public async Task Searching_asks_twice_once_and_then_remembers()
    {
        var usda = new PretendUsda(HttpStatusCode.OK,
            """{"foods":[{"fdcId":5,"description":"Egg, raw","foodNutrients":[{"nutrientId":1003,"value":1},{"nutrientId":1004,"value":1},{"nutrientId":1005,"value":1}]},{"fdcId":6,"description":"EGG, RAW","foodNutrients":[{"nutrientId":1003,"value":1},{"nutrientId":1004,"value":1},{"nutrientId":1005,"value":1}]}]}""");
        var client = Client(usda);
        var cancel = TestContext.Current.CancellationToken;

        var result = await client.Search("egg", cancel);
        await client.Search(" EGG! ", cancel);

        Assert.Equal(2, usda.Asked.Count); // basic and branded
        Assert.Contains("(egg OR egg*)", usda.Asked[0]);
        Assert.Equal(["usda-5"], result.Basic.Select(f => f.Id)); // the repeat is dropped
    }

    [Fact]
    public async Task Nothing_to_search_for_asks_nothing()
    {
        var usda = new PretendUsda(HttpStatusCode.OK, "{}");
        Assert.Empty((await Client(usda).Search("?!", TestContext.Current.CancellationToken)).Basic);
        Assert.Empty(usda.Asked);
    }

    [Fact]
    public async Task A_failure_is_not_remembered()
    {
        var usda = new PretendUsda(HttpStatusCode.TooManyRequests, "");
        var client = Client(usda);
        for (var i = 0; i < 2; i++)
            await Assert.ThrowsAsync<HttpRequestException>(() => client.Search("egg", TestContext.Current.CancellationToken));
        Assert.Equal(4, usda.Asked.Count);
    }
}
