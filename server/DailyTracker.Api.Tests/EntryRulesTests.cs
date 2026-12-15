using DailyTracker.Api.Entries;
using DailyTracker.Api.Foods;
using DailyTracker.Api.Water;
using DailyTracker.Api.Weight;

namespace DailyTracker.Api.Tests;

public class EntryRulesTests
{
    private static readonly DateOnly Today = new(2026, 12, 15);
    private static readonly WaterRequest Drink = new(Today, 237, new DateTimeOffset(2026, 12, 15, 9, 0, 0, TimeSpan.Zero));

    [Theory]
    [InlineData("2016-01-01", true)]  // years ago
    [InlineData("2026-12-14", true)]  // yesterday
    [InlineData("2026-12-15", true)]
    [InlineData("2026-12-16", false)]
    public void Any_past_day_is_allowed_but_not_the_future(string date, bool ok)
    {
        var day = DateOnly.Parse(date);

        Assert.Equal(ok, WaterRules.Check(Drink with { Date = day }, Today).Count == 0);
        Assert.Equal(ok, WeightRules.Check(day, new(80), Today).Count == 0);
        Assert.Equal(ok, FoodRules.Check(FoodRulesTests.Breakfast with { Date = day }, Today).Count == 0);
    }

    [Theory]
    [InlineData("2026-12-15T09:59:00", "2026-12-15")]
    [InlineData("2026-12-15T10:00:00", "2026-12-16")] // midnight on Kiritimati, the first place to start a day
    public void The_latest_date_is_one_that_has_started_somewhere(string utcNow, string latest)
    {
        Assert.Equal(DateOnly.Parse(latest), EntryRules.LatestDate(DateTime.Parse(utcNow)));
    }

    [Theory]
    [InlineData(0, false)]
    [InlineData(1, true)]
    [InlineData(946, true)]  // 32 fl oz
    [InlineData(4000, true)]
    [InlineData(4001, false)]
    public void Water_must_be_1_to_4000_ml(int amount, bool ok)
    {
        Assert.Equal(ok, WaterRules.Check(Drink with { AmountMl = amount }, Today).Count == 0);
    }

    [Theory]
    [InlineData(19, false)]
    [InlineData(20, true)]
    [InlineData(400, true)]
    [InlineData(401, false)]
    public void Weight_must_be_20_to_400_kg(int weight, bool ok)
    {
        Assert.Equal(ok, WeightRules.Check(Today, new(weight), Today).Count == 0);
    }

    [Fact]
    public void Missing_values_are_reported()
    {
        Assert.Equal(["amountMl", "date", "loggedAt"], WaterRules.Check(new(null, null, null), Today).Keys.Order());
        Assert.Equal(["weightKg"], WeightRules.Check(Today, new(null), Today).Keys);
    }
}
