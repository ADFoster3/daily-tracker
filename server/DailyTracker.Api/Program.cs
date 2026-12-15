var builder = WebApplication.CreateBuilder(args);

// Describes our endpoints as a JSON document (OpenAPI), handy for checking them while developing.
builder.Services.AddOpenApi();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    // Available at /openapi/v1.json on your own machine only, not in production.
    app.MapOpenApi();
}

app.Run();
