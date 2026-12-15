using System.Text.Json;
using System.Text.Json.Serialization;
using DailyTracker.Api.Data;
using DailyTracker.Api.Foods;
using DailyTracker.Api.Foods.Usda;
using DailyTracker.Api.Profiles;
using DailyTracker.Api.Water;
using DailyTracker.Api.Weight;
using DotNetEnv;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

// On your machine, the database address is in .env.local at the repo root (written by `neon env pull`).
// On Render that file doesn't exist, and real environment variables are used instead.
// NoClobber: a variable that is already set wins over the file.
Env.NoClobber().TraversePath().Load(".env.local");

var builder = WebApplication.CreateBuilder(args);

// The app uses Neon's pooled address. The `dotnet ef` tool changes tables, which needs the direct one.
var databaseUrlName = EF.IsDesignTime ? "DATABASE_URL_UNPOOLED" : "DATABASE_URL";
var databaseUrl = builder.Configuration[databaseUrlName]
    ?? throw new InvalidOperationException($"{databaseUrlName} is not set. Run `neon env pull` in the repo root.");

builder.Services.AddDbContext<AppDbContext>(options => options.UseNpgsql(NeonConnection.FromUrl(databaseUrl)));
builder.Services.AddDataProtection().PersistKeysToDbContext<AppDbContext>();

// Email and password accounts, stored through AppDbContext.
builder.Services.AddIdentityApiEndpoints<AppUser>().AddEntityFrameworkStores<AppDbContext>();
builder.Services.AddAuthorization();

// Send and accept choices as words ("male", "us") instead of numbers.
builder.Services.ConfigureHttpJsonOptions(options => options.SerializerOptions.Converters.Add(
    new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false)));

// Food search, through USDA FoodData Central.
builder.AddUsda();

// Describes our endpoints as a JSON document (OpenAPI), handy for checking them while developing.
builder.Services.AddOpenApi();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    // Available at /openapi/v1.json on your own machine only, not in production.
    app.MapOpenApi();
}

// Once deployed, this server also hands out the built web app, from its wwwroot folder.
app.UseDefaultFiles(); // "/" means index.html
app.UseStaticFiles(new StaticFileOptions
{
    // Files in /assets get a new name whenever they change, so browsers can keep them for good.
    // Everything else is checked each time, so a new version is noticed right away.
    OnPrepareResponse = file => file.Context.Response.Headers.CacheControl =
        file.Context.Request.Path.StartsWithSegments("/assets") ? "public, max-age=31536000, immutable" : "no-cache",
});

var auth = app.MapGroup("/api/auth");

// The site is public, so creating accounts is off unless the Registration:Open setting turns it on.
// On Render that setting is the environment variable Registration__Open.
var registrationOpen = app.Configuration.GetValue<bool>("Registration:Open");

// Microsoft's ready-made endpoints: /register, /login, /manage/info and a few more.
auth.MapIdentityApi<AppUser>().AddEndpointFilter(async (context, next) =>
    !registrationOpen && context.HttpContext.Request.Path.StartsWithSegments("/api/auth/register")
        ? Results.Problem("RegistrationClosed", statusCode: StatusCodes.Status403Forbidden)
        : await next(context));

// They don't include a way to sign out, so this is ours. It tells the browser to delete the cookie.
auth.MapPost("/logout", async (SignInManager<AppUser> signInManager) =>
{
    await signInManager.SignOutAsync();
    return Results.NoContent();
}).RequireAuthorization();

app.MapProfileEndpoints();
app.MapWaterEndpoints();
app.MapWeightEndpoints();
app.MapFoodEndpoints();
app.MapFoodEntryEndpoints();
app.MapUsdaEndpoints();

app.Run();
