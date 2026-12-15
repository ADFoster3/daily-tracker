using DailyTracker.Api.Profiles;

namespace DailyTracker.Api.Tests;

public class ProfileRulesTests
{
    private static readonly DateOnly Today = new(2026, 12, 15);

    // A profile with nothing wrong. Each test changes one thing about it.
    private static readonly ProfileRequest Valid = new(
        HeightCm: 180.34m,
        BirthDate: new DateOnly(1995, 6, 1),
        Sex: Sex.Male,
        WaterGoalMl: 2500,
        ProteinGoalG: 150,
        Units: Units.Us);

    [Fact]
    public void A_normal_profile_has_no_errors()
    {
        Assert.Empty(ProfileRules.Check(Valid, Today));
    }

    [Fact]
    public void An_empty_profile_reports_every_field()
    {
        var errors = ProfileRules.Check(new(null, null, null, null, null, null), Today);

        Assert.Equal(
            ["birthDate", "heightCm", "proteinGoalG", "sex", "units", "waterGoalMl"],
            errors.Keys.Order());
    }

    [Theory]
    [InlineData(99, false)]
    [InlineData(100, true)]
    [InlineData(250, true)]
    [InlineData(251, false)]
    public void Height_must_be_100_to_250_cm(int height, bool ok)
    {
        AssertField("heightCm", ok, Valid with { HeightCm = height });
    }

    [Theory]
    [InlineData("2013-12-15", true)]   // turns 13 today
    [InlineData("2013-12-16", false)]  // turns 13 tomorrow
    [InlineData("2027-01-01", false)]  // not born yet
    [InlineData("1905-12-16", true)]   // still 120, turns 121 tomorrow
    [InlineData("1905-12-15", false)]  // turns 121 today
    public void Age_must_be_13_to_120(string birthDate, bool ok)
    {
        AssertField("birthDate", ok, Valid with { BirthDate = DateOnly.Parse(birthDate) });
    }

    [Theory]
    [InlineData(499, false)]
    [InlineData(500, true)]
    [InlineData(8000, true)]
    [InlineData(8001, false)]
    public void Water_goal_must_be_500_to_8000_ml(int goal, bool ok)
    {
        AssertField("waterGoalMl", ok, Valid with { WaterGoalMl = goal });
    }

    [Theory]
    [InlineData(19, false)]
    [InlineData(20, true)]
    [InlineData(400, true)]
    [InlineData(401, false)]
    public void Protein_goal_must_be_20_to_400_g(int goal, bool ok)
    {
        AssertField("proteinGoalG", ok, Valid with { ProteinGoalG = goal });
    }

    // Either there are no errors at all, or the only one is for the field being tested.
    private static void AssertField(string field, bool ok, ProfileRequest request)
    {
        var expected = ok ? Array.Empty<string>() : [field];
        Assert.Equal(expected, ProfileRules.Check(request, Today).Keys);
    }
}
