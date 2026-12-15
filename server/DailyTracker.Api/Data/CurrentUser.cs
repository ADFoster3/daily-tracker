using System.Security.Claims;

namespace DailyTracker.Api.Data;

public static class CurrentUser
{
    // The id comes from the sign-in cookie, never from the request,
    // so nobody can read or change someone else's data.
    public static string Id(this ClaimsPrincipal user) => user.FindFirstValue(ClaimTypes.NameIdentifier)!;
}
