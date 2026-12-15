using System.Security.Claims;
using DailyTracker.Api.Data;
using DailyTracker.Api.Entries;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DailyTracker.Api.Foods;

public record FoodEntryResponse(
    Guid Id, DateOnly Date, Meal Meal, string FoodId, decimal Quantity, string Unit,
    decimal Kcal, decimal ProteinG, decimal FatG, decimal CarbsG, DateTimeOffset LoggedAt);

// What a person ate.
public static class FoodEntryEndpoints
{
    public static void MapFoodEntryEndpoints(this IEndpointRouteBuilder app)
    {
        var entries = app.MapGroup("/api/food-entries").RequireAuthorization();
        entries.MapGet("/", List);
        entries.MapPut("/{id:guid}", Save);
        entries.MapDelete("/{id:guid}", Delete);
    }

    // Everything since a date, oldest first. The phone uses it for today, recents and repeats.
    private static async Task<Ok<List<FoodEntryResponse>>> List(DateOnly from, ClaimsPrincipal user, AppDbContext db)
    {
        var userId = user.Id();
        return TypedResults.Ok(await db.FoodEntries
            .Where(e => e.UserId == userId && e.Date >= from)
            .OrderBy(e => e.Date).ThenBy(e => e.LoggedAt)
            .Select(e => new FoodEntryResponse(e.Id, e.Date, e.Meal, e.FoodId, e.Quantity, e.Unit,
                e.Kcal, e.ProteinG, e.FatG, e.CarbsG, e.LoggedAt))
            .ToListAsync());
    }

    private static async Task<Results<NoContent, ValidationProblem>> Save(
        Guid id, FoodEntryRequest request, ClaimsPrincipal user, AppDbContext db)
    {
        var userId = user.Id();
        var errors = FoodRules.Check(request, EntryRules.LatestDate(DateTime.UtcNow));

        // The phone sends a new food before the entry that uses it, so it should be here by now.
        if (errors.Count == 0 && !await db.Foods.AnyAsync(f => f.UserId == userId && f.Id == request.FoodId))
            errors["foodId"] = ["This food isn't on your list."];
        if (errors.Count > 0)
            return TypedResults.ValidationProblem(errors);

        // Insert or replace in a single step, for the reason explained in WaterEndpoints.
        await db.Database.ExecuteSqlAsync($"""
            INSERT INTO "FoodEntries" ("UserId", "Id", "Date", "Meal", "FoodId", "Quantity", "Unit",
                                       "Kcal", "ProteinG", "FatG", "CarbsG", "Source", "LoggedAt")
            VALUES ({userId}, {id}, {request.Date}, {request.Meal!.Value.ToString()}, {request.FoodId},
                    {request.Quantity}, {request.Unit}, {request.Kcal}, {request.ProteinG}, {request.FatG},
                    {request.CarbsG}, {nameof(EntrySource.Typed)}, {request.LoggedAt!.Value.ToUniversalTime()})
            ON CONFLICT ("UserId", "Id") DO UPDATE
            SET "Date" = excluded."Date", "Meal" = excluded."Meal", "FoodId" = excluded."FoodId",
                "Quantity" = excluded."Quantity", "Unit" = excluded."Unit", "Kcal" = excluded."Kcal",
                "ProteinG" = excluded."ProteinG", "FatG" = excluded."FatG", "CarbsG" = excluded."CarbsG",
                "LoggedAt" = excluded."LoggedAt"
            """);
        return TypedResults.NoContent();
    }

    private static async Task<NoContent> Delete(Guid id, ClaimsPrincipal user, AppDbContext db)
    {
        var userId = user.Id();
        await db.FoodEntries.Where(e => e.UserId == userId && e.Id == id).ExecuteDeleteAsync();
        return TypedResults.NoContent();
    }
}
