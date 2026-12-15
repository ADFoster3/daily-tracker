namespace DailyTracker.Api.Profiles;

// One row per person: the numbers the daily goals and calorie estimates are worked out from.
// Always metric here. The app converts to pounds, feet and fluid ounces for display.
public class Profile
{
    public required string UserId { get; init; }
    public decimal HeightCm { get; set; }

    // The birth date rather than the age, because an age goes out of date.
    public DateOnly BirthDate { get; set; }

    public Sex Sex { get; set; }
    public int WaterGoalMl { get; set; }
    public int ProteinGoalG { get; set; }
    public Units Units { get; set; }
}

// The resting-burn formula (milestone 4) has one version for each.
public enum Sex { Male, Female }

// How the app shows numbers. It doesn't change how they are stored.
public enum Units { Us, Metric }
