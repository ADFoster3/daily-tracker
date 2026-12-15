using System.Security.Claims;
using DailyTracker.Api.Data;
using DailyTracker.Api.Entries;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DailyTracker.Api.Water;

public record WaterResponse(Guid Id, DateOnly Date, int AmountMl, DateTimeOffset LoggedAt);

public static class WaterEndpoints
{
    public static void MapWaterEndpoints(this IEndpointRouteBuilder app)
    {
        var water = app.MapGroup("/api/water").RequireAuthorization();
        water.MapGet("/", List);
        water.MapPut("/{id:guid}", Save);
        water.MapDelete("/{id:guid}", Delete);
    }

    // One day's drinks, oldest first.
    private static async Task<Ok<List<WaterResponse>>> List(DateOnly date, ClaimsPrincipal user, AppDbContext db)
    {
        var userId = user.Id();
        return TypedResults.Ok(await db.WaterEntries
            .Where(w => w.UserId == userId && w.Date == date)
            .OrderBy(w => w.LoggedAt)
            .Select(w => new WaterResponse(w.Id, w.Date, w.AmountMl, w.LoggedAt))
            .ToListAsync());
    }

    private static async Task<Results<NoContent, ValidationProblem>> Save(
        Guid id, WaterRequest request, ClaimsPrincipal user, AppDbContext db)
    {
        var errors = WaterRules.Check(request, DateOnly.FromDateTime(DateTime.UtcNow));
        if (errors.Count > 0)
            return TypedResults.ValidationProblem(errors);

        // "Insert, or update if it's already there" as a single step. The phone resends when it
        // gets no answer, so two copies can arrive together. Checking first and then inserting
        // would leave a gap between the two where both copies could slip in.
        // The {values} are sent separately from the SQL text, so they can't be run as SQL.
        await db.Database.ExecuteSqlAsync($"""
            INSERT INTO "WaterEntries" ("UserId", "Id", "Date", "AmountMl", "Source", "LoggedAt")
            VALUES ({user.Id()}, {id}, {request.Date}, {request.AmountMl}, {nameof(EntrySource.Typed)},
                    {request.LoggedAt!.Value.ToUniversalTime()})
            ON CONFLICT ("UserId", "Id") DO UPDATE
            SET "Date" = excluded."Date", "AmountMl" = excluded."AmountMl", "LoggedAt" = excluded."LoggedAt"
            """);
        return TypedResults.NoContent();
    }

    // Deleting something already gone counts as success, so this is safe to resend too.
    private static async Task<NoContent> Delete(Guid id, ClaimsPrincipal user, AppDbContext db)
    {
        var userId = user.Id();
        await db.WaterEntries.Where(w => w.UserId == userId && w.Id == id).ExecuteDeleteAsync();
        return TypedResults.NoContent();
    }
}
