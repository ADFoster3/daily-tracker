using System.Security.Claims;
using System.Text.Json;
using DailyTracker.Api.Data;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DailyTracker.Api.Foods;

public record FoodResponse(
    string Id, string Name, string? Brand, decimal? ServingGrams,
    decimal Kcal, decimal ProteinG, decimal FatG, decimal CarbsG,
    bool KcalEstimated, List<Portion> Portions, bool Favorite);

// The foods a person has used or made up.
public static class FoodEndpoints
{
    public static void MapFoodEndpoints(this IEndpointRouteBuilder app)
    {
        var foods = app.MapGroup("/api/foods").RequireAuthorization();
        foods.MapGet("/", List);
        foods.MapPut("/{id}", Save);
    }

    private static async Task<Ok<List<FoodResponse>>> List(ClaimsPrincipal user, AppDbContext db)
    {
        var userId = user.Id();
        // AsNoTracking: we only read these, so EF needn't watch them for changes.
        var foods = await db.Foods.AsNoTracking().Where(f => f.UserId == userId).OrderBy(f => f.Name).ToListAsync();
        return TypedResults.Ok(foods.Select(f => new FoodResponse(
            f.Id, f.Name, f.Brand, f.ServingGrams, f.Kcal, f.ProteinG, f.FatG, f.CarbsG,
            f.KcalEstimated, f.Portions, f.Favorite)).ToList());
    }

    // Adds a food, or replaces it. Marking a favorite and correcting a food both come through here.
    private static async Task<Results<NoContent, ValidationProblem>> Save(
        string id, FoodRequest request, ClaimsPrincipal user, AppDbContext db)
    {
        var errors = FoodRules.Check(id, request);
        if (errors.Count > 0)
            return TypedResults.ValidationProblem(errors);

        // The portions are stored together in one column, as JSON text.
        var portions = JsonSerializer.Serialize(request.Portions ?? []);

        // Insert or replace in a single step, for the reason explained in WaterEndpoints.
        await db.Database.ExecuteSqlAsync($"""
            INSERT INTO "Foods" ("UserId", "Id", "Name", "Brand", "ServingGrams", "Kcal", "ProteinG", "FatG", "CarbsG",
                                 "KcalEstimated", "Portions", "Favorite")
            VALUES ({user.Id()}, {id}, {request.Name}, {request.Brand}, {request.ServingGrams}, {request.Kcal},
                    {request.ProteinG}, {request.FatG}, {request.CarbsG}, {request.KcalEstimated},
                    {portions}::jsonb, {request.Favorite})
            ON CONFLICT ("UserId", "Id") DO UPDATE
            SET "Name" = excluded."Name", "Brand" = excluded."Brand", "ServingGrams" = excluded."ServingGrams",
                "Kcal" = excluded."Kcal", "ProteinG" = excluded."ProteinG", "FatG" = excluded."FatG",
                "CarbsG" = excluded."CarbsG", "KcalEstimated" = excluded."KcalEstimated",
                "Portions" = excluded."Portions", "Favorite" = excluded."Favorite"
            """);
        return TypedResults.NoContent();
    }
}
