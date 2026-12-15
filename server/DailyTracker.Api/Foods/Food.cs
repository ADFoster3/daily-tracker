namespace DailyTracker.Api.Foods;

// One way to measure a food, such as "egg" = 34 grams.
public record Portion(string Name, decimal Grams);

// A food someone has used or made up. Each person has their own list.
public class Food
{
    public required string UserId { get; init; }

    // Says where the food came from: "usda-747997" for USDA's food 747997, or "own-" and a random
    // id for one you typed in. Picking the same USDA food twice gives the same id, so no duplicates.
    public required string Id { get; init; }

    public required string Name { get; set; }
    public string? Brand { get; set; }

    // The numbers below are for this many grams: 100 for USDA foods.
    // Empty means they are for "one serving" of unknown weight, which is fine for your own foods.
    public decimal? ServingGrams { get; set; }
    public decimal Kcal { get; set; }
    public decimal ProteinG { get; set; }
    public decimal FatG { get; set; }
    public decimal CarbsG { get; set; }

    // True when USDA listed no calories and they were worked out from the protein, fat and carbs.
    public bool KcalEstimated { get; set; }

    public List<Portion> Portions { get; set; } = [];
    public bool Favorite { get; set; }
}
