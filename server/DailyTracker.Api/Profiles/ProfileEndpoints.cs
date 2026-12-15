using System.Security.Claims;
using DailyTracker.Api.Data;
using Microsoft.AspNetCore.Http.HttpResults;

namespace DailyTracker.Api.Profiles;

// What the app gets back. It leaves out the user id, which the app has no use for.
public record ProfileResponse(
    decimal HeightCm,
    DateOnly BirthDate,
    Sex Sex,
    int WaterGoalMl,
    int ProteinGoalG,
    Units Units);

public static class ProfileEndpoints
{
    public static void MapProfileEndpoints(this IEndpointRouteBuilder app)
    {
        // RequireAuthorization: anyone who isn't signed in gets a 401 before our code runs.
        var profile = app.MapGroup("/api/profile").RequireAuthorization();
        profile.MapGet("/", Get);
        profile.MapPut("/", Save);
    }

    // 404 means "signed in, but not set up yet". The app then shows the setup screen.
    private static async Task<Results<Ok<ProfileResponse>, NotFound>> Get(ClaimsPrincipal user, AppDbContext db)
    {
        var profile = await db.Profiles.FindAsync(user.Id());
        return profile is null ? TypedResults.NotFound() : TypedResults.Ok(ToResponse(profile));
    }

    // Creates the profile the first time and updates it after that.
    private static async Task<Results<Ok<ProfileResponse>, ValidationProblem>> Save(
        ProfileRequest request, ClaimsPrincipal user, AppDbContext db)
    {
        var errors = ProfileRules.Check(request, DateOnly.FromDateTime(DateTime.UtcNow));
        if (errors.Count > 0)
            return TypedResults.ValidationProblem(errors);

        var userId = user.Id();
        var profile = await db.Profiles.FindAsync(userId);
        if (profile is null)
        {
            profile = new Profile { UserId = userId };
            db.Profiles.Add(profile);
        }

        // "!" tells the compiler these can't be null: the rules above already checked.
        profile.HeightCm = request.HeightCm!.Value;
        profile.BirthDate = request.BirthDate!.Value;
        profile.Sex = request.Sex!.Value;
        profile.WaterGoalMl = request.WaterGoalMl!.Value;
        profile.ProteinGoalG = request.ProteinGoalG!.Value;
        profile.Units = request.Units!.Value;

        await db.SaveChangesAsync();
        return TypedResults.Ok(ToResponse(profile));
    }

    private static ProfileResponse ToResponse(Profile p) =>
        new(p.HeightCm, p.BirthDate, p.Sex, p.WaterGoalMl, p.ProteinGoalG, p.Units);
}
