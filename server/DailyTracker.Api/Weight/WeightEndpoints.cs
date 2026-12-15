using System.Security.Claims;
using DailyTracker.Api.Data;
using DailyTracker.Api.Entries;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DailyTracker.Api.Weight;

public record WeightResponse(DateOnly Date, decimal WeightKg);

public static class WeightEndpoints
{
    public static void MapWeightEndpoints(this IEndpointRouteBuilder app)
    {
        var weight = app.MapGroup("/api/weight").RequireAuthorization();
        weight.MapGet("/", List);
        weight.MapPut("/{date}", Save);
        weight.MapDelete("/{date}", Delete);
    }

    // Oldest first, ready to draw. Without "from", it returns every weight ever logged.
    private static async Task<Ok<List<WeightResponse>>> List(DateOnly? from, ClaimsPrincipal user, AppDbContext db)
    {
        var userId = user.Id();
        return TypedResults.Ok(await db.WeightEntries
            .Where(w => w.UserId == userId && (from == null || w.Date >= from))
            .OrderBy(w => w.Date)
            .Select(w => new WeightResponse(w.Date, w.WeightKg))
            .ToListAsync());
    }

    private static async Task<Results<NoContent, ValidationProblem>> Save(
        DateOnly date, WeightRequest request, ClaimsPrincipal user, AppDbContext db)
    {
        var errors = WeightRules.Check(date, request, DateOnly.FromDateTime(DateTime.UtcNow));
        if (errors.Count > 0)
            return TypedResults.ValidationProblem(errors);

        // Insert or replace in a single step, for the reason explained in WaterEndpoints.
        await db.Database.ExecuteSqlAsync($"""
            INSERT INTO "WeightEntries" ("UserId", "Date", "WeightKg", "Source")
            VALUES ({user.Id()}, {date}, {request.WeightKg}, {nameof(EntrySource.Typed)})
            ON CONFLICT ("UserId", "Date") DO UPDATE
            SET "WeightKg" = excluded."WeightKg", "Source" = excluded."Source"
            """);
        return TypedResults.NoContent();
    }

    private static async Task<NoContent> Delete(DateOnly date, ClaimsPrincipal user, AppDbContext db)
    {
        var userId = user.Id();
        await db.WeightEntries.Where(w => w.UserId == userId && w.Date == date).ExecuteDeleteAsync();
        return TypedResults.NoContent();
    }
}
