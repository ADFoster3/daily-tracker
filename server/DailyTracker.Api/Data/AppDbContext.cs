using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace DailyTracker.Api.Data;

// Our view of the database: each DbSet is a table.
// IdentityUserContext adds the sign-in tables (users, but no roles, because we don't need them).
public class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityUserContext<AppUser>(options), IDataProtectionKeyContext
{
    // The keys that protect sign-in cookies. Render wipes its disk whenever the app sleeps,
    // so they live here. Otherwise everyone would be signed out each time.
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();
}
