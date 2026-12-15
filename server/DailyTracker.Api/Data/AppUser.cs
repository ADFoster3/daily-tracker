using Microsoft.AspNetCore.Identity;

namespace DailyTracker.Api.Data;

// One person who can sign in. IdentityUser already has the id, email and password hash.
public class AppUser : IdentityUser;
