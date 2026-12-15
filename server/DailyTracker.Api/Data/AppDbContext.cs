using DailyTracker.Api.Profiles;
using DailyTracker.Api.Water;
using DailyTracker.Api.Weight;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace DailyTracker.Api.Data;

// Our view of the database: each DbSet is a table.
// IdentityUserContext adds the sign-in tables (users, but no roles, because we don't need them).
public class AppDbContext(DbContextOptions<AppDbContext> options)
    : IdentityUserContext<AppUser>(options), IDataProtectionKeyContext
{
    public DbSet<Profile> Profiles => Set<Profile>();
    public DbSet<WaterEntry> WaterEntries => Set<WaterEntry>();
    public DbSet<WeightEntry> WeightEntries => Set<WeightEntry>();

    // The keys that protect sign-in cookies. Render wipes its disk whenever the app sleeps,
    // so they live here. Otherwise everyone would be signed out each time.
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        // Sets up the sign-in tables. Leaving this out would drop them from the model.
        base.OnModelCreating(builder);

        builder.Entity<Profile>(profile =>
        {
            // The user's id is also the profile's id, so one person can't have two profiles.
            profile.HasKey(p => p.UserId);

            // It must belong to a real user, and deleting the user deletes the profile.
            profile.HasOne<AppUser>().WithOne().HasForeignKey<Profile>(p => p.UserId);

            // Up to 999.99, exact to two decimals, so 5 ft 11 in (180.34 cm) is kept exactly.
            profile.Property(p => p.HeightCm).HasPrecision(5, 2);

            // Store the words "Male" and "Us" rather than numbers, so the table is readable
            // and reordering the lists in code can't change what old rows mean.
            profile.Property(p => p.Sex).HasConversion<string>().HasMaxLength(10);
            profile.Property(p => p.Units).HasConversion<string>().HasMaxLength(10);
        });

        builder.Entity<WaterEntry>(water =>
        {
            // The key includes the user, so one person's entry can never overwrite another's.
            water.HasKey(w => new { w.UserId, w.Id });
            water.HasOne<AppUser>().WithMany().HasForeignKey(w => w.UserId);
            water.Property(w => w.Source).HasConversion<string>().HasMaxLength(10);

            // Lets the database jump straight to one person's day instead of reading every row.
            water.HasIndex(w => new { w.UserId, w.Date });
        });

        builder.Entity<WeightEntry>(weight =>
        {
            // One weight per person per day.
            weight.HasKey(w => new { w.UserId, w.Date });
            weight.HasOne<AppUser>().WithMany().HasForeignKey(w => w.UserId);
            weight.Property(w => w.WeightKg).HasPrecision(5, 2);
            weight.Property(w => w.Source).HasConversion<string>().HasMaxLength(10);
        });
    }
}
