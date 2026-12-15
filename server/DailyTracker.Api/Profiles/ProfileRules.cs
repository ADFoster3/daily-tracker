namespace DailyTracker.Api.Profiles;

// What the app sends when saving. Everything is nullable ("?") so that a missing value
// arrives as null and gets a clear message, instead of silently becoming 0 or "male".
public record ProfileRequest(
    decimal? HeightCm,
    DateOnly? BirthDate,
    Sex? Sex,
    int? WaterGoalMl,
    int? ProteinGoalG,
    Units? Units);

public static class ProfileRules
{
    // Returns the problems found, by field name. Empty means the profile is fine to save.
    // Today's date is passed in, not looked up, so the tests can pick a fixed day.
    public static Dictionary<string, string[]> Check(ProfileRequest request, DateOnly today)
    {
        var errors = new Dictionary<string, string[]>();

        // "is not (>= 100 and <= 250)" is also true for null, so this covers a missing value too.
        if (request.HeightCm is not (>= 100 and <= 250))
            errors["heightCm"] = ["Height must be between 100 and 250 cm."];

        if (request.BirthDate is not { } birthDate)
            errors["birthDate"] = ["Birth date is required."];
        else if (birthDate > today.AddYears(-13) || birthDate <= today.AddYears(-121))
            errors["birthDate"] = ["Age must be between 13 and 120."];

        if (request.Sex is null)
            errors["sex"] = ["Sex is required, because the calorie formula depends on it."];

        if (request.WaterGoalMl is not (>= 500 and <= 8000))
            errors["waterGoalMl"] = ["Water goal must be between 500 and 8000 ml."];

        if (request.ProteinGoalG is not (>= 20 and <= 400))
            errors["proteinGoalG"] = ["Protein goal must be between 20 and 400 g."];

        if (request.Units is null)
            errors["units"] = ["Units are required."];

        return errors;
    }
}
