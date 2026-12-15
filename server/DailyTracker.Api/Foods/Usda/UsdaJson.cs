namespace DailyTracker.Api.Foods.Usda;

// The parts of USDA's answers that we use. Search and details describe the same things differently.

public record UsdaSearch(List<UsdaSearchFood>? Foods);

public record UsdaSearchFood(
    int FdcId, string? Description, string? DataType, string? BrandOwner, string? BrandName,
    decimal? ServingSize, string? ServingSizeUnit, string? HouseholdServingFullText,
    List<UsdaSearchNutrient>? FoodNutrients, List<UsdaMeasure>? FoodMeasures);

public record UsdaSearchNutrient(int NutrientId, decimal? Value);

public record UsdaMeasure(string? DisseminationText, decimal? GramWeight);

public record UsdaDetails(
    int FdcId, string? Description, string? BrandOwner, string? BrandName,
    decimal? ServingSize, string? ServingSizeUnit, string? HouseholdServingFullText,
    List<UsdaNutrient>? FoodNutrients, List<UsdaPortion>? FoodPortions);

public record UsdaNutrient(UsdaNutrientName? Nutrient, decimal? Amount);

public record UsdaNutrientName(int Id);

public record UsdaPortion(
    decimal? Amount, UsdaUnit? MeasureUnit, string? Modifier, string? PortionDescription, decimal? GramWeight);

public record UsdaUnit(string? Name);
