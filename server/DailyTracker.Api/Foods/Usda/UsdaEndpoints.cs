using System.Net;
using Microsoft.AspNetCore.Http.HttpResults;

namespace DailyTracker.Api.Foods.Usda;

public static class UsdaEndpoints
{
    public static void AddUsda(this WebApplicationBuilder builder)
    {
        builder.Services.AddMemoryCache();
        builder.Services.AddHttpClient<UsdaClient>(http =>
        {
            http.BaseAddress = new Uri("https://api.nal.usda.gov/fdc/v1/");
            http.Timeout = TimeSpan.FromSeconds(20);
            // Locally from `dotnet user-secrets`, on Render from the variable Usda__ApiKey.
            // Sent as a header, because web addresses end up in logs.
            http.DefaultRequestHeaders.Add("X-Api-Key", builder.Configuration["Usda:ApiKey"]);
        }).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler
        {
            // USDA's answers run to several megabytes, and shrink a lot when compressed.
            AutomaticDecompression = DecompressionMethods.All,
        });
    }

    public static void MapUsdaEndpoints(this IEndpointRouteBuilder app)
    {
        var foods = app.MapGroup("/api/foods").RequireAuthorization();
        foods.MapGet("/search", Search);
        foods.MapGet("/usda/{id:int:min(1)}", Find);
    }

    private static async Task<Results<Ok<FoodSearchResponse>, ProblemHttpResult>> Search(
        string q, UsdaClient usda, ILogger<UsdaClient> log, CancellationToken cancel)
    {
        if (q.Length > 100)
            q = q[..100];
        try
        {
            return TypedResults.Ok(await usda.Search(q, cancel));
        }
        catch (Exception error) when (IsUsdaTrouble(error, cancel))
        {
            return Unavailable(error, log);
        }
    }

    private static async Task<Results<Ok<FoodResponse>, NotFound, ProblemHttpResult>> Find(
        int id, UsdaClient usda, ILogger<UsdaClient> log, CancellationToken cancel)
    {
        try
        {
            return await usda.Find(id, cancel) is { } food ? TypedResults.Ok(food) : TypedResults.NotFound();
        }
        catch (Exception error) when (IsUsdaTrouble(error, cancel))
        {
            return Unavailable(error, log);
        }
    }

    // Refused, unreachable, or too slow. Not: the phone gave up waiting, which needs no answer.
    private static bool IsUsdaTrouble(Exception error, CancellationToken cancel) =>
        error is HttpRequestException or System.Text.Json.JsonException
        || (error is TaskCanceledException && !cancel.IsCancellationRequested);

    private static ProblemHttpResult Unavailable(Exception error, ILogger log)
    {
        log.LogWarning("USDA search failed: {Reason}", error.Message);
        return TypedResults.Problem("FoodSearchUnavailable", statusCode: StatusCodes.Status503ServiceUnavailable);
    }
}
