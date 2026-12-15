using DailyTracker.Api.Foods;

namespace DailyTracker.Api.Tests;

public class FoodRulesTests
{
    private static readonly DateOnly Today = new(2026, 12, 15);
    private static readonly FoodRequest Egg = new("Egg white", null, 100, 55, 10.7m, 0, 2.36m, false, [new("egg", 34)], false);

    public static readonly FoodEntryRequest Breakfast = new(
        Today, Meal.Breakfast, "usda-747997", 2, "egg", 37.4m, 7.3m, 0, 1.6m,
        new DateTimeOffset(2026, 12, 15, 9, 0, 0, TimeSpan.Zero));

    [Theory]
    [InlineData("usda-747997", true)]
    [InlineData("own-0b8f6c1e-2f43-4a53-9f0e-6d1c2b3a4f5e", true)]
    [InlineData("usda-", false)]
    [InlineData("usda-12x", false)]
    [InlineData("own-eggs", false)]
    [InlineData("usda-747997\n", false)]
    public void Ids_say_where_a_food_came_from(string id, bool ok)
    {
        Assert.Equal(ok, FoodRules.Check(id, Egg).Count == 0);
    }

    [Fact]
    public void Your_own_food_needs_no_weight_or_portions()
    {
        Assert.Empty(FoodRules.Check("own-0b8f6c1e-2f43-4a53-9f0e-6d1c2b3a4f5e", Egg with { ServingGrams = null, Portions = null }));
    }

    [Fact]
    public void Missing_values_are_reported()
    {
        Assert.Equal(["carbsG", "fatG", "kcal", "name", "proteinG"],
            FoodRules.Check("usda-1", new(" ", null, null, null, null, null, null, false, null, false)).Keys.Order());
        Assert.Equal(["carbsG", "date", "fatG", "foodId", "kcal", "loggedAt", "meal", "proteinG", "quantity", "unit"],
            FoodRules.Check(new(null, null, null, null, null, null, null, null, null, null), Today).Keys.Order());
    }

    [Fact]
    public void Impossible_numbers_are_refused()
    {
        Assert.Equal(["kcal"], FoodRules.Check("usda-1", Egg with { Kcal = -1 }).Keys);
        Assert.Equal(["servingGrams"], FoodRules.Check("usda-1", Egg with { ServingGrams = 0 }).Keys);
        Assert.Equal(["portions"], FoodRules.Check("usda-1", Egg with { Portions = [new("egg", 0)] }).Keys);
        Assert.Equal(["quantity"], FoodRules.Check(Breakfast with { Quantity = 0 }, Today).Keys);
        Assert.Equal(["proteinG"], FoodRules.Check(Breakfast with { ProteinG = 2001 }, Today).Keys);
    }
}
