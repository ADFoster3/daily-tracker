using DailyTracker.Api.Data;
using Npgsql;

namespace DailyTracker.Api.Tests;

public class NeonConnectionTests
{
    [Fact]
    public void FromUrl_splits_the_address_into_its_parts()
    {
        var result = Parse("postgresql://alice:secret@db.example.com/tracker?sslmode=require");

        Assert.Equal("db.example.com", result.Host);
        Assert.Equal(5432, result.Port);
        Assert.Equal("tracker", result.Database);
        Assert.Equal("alice", result.Username);
        Assert.Equal("secret", result.Password);
    }

    [Fact]
    public void FromUrl_decodes_special_characters_in_the_password()
    {
        // %40 is "@" and %3A is ":". Both have a special meaning inside an address.
        var result = Parse("postgresql://alice:p%40ss%3Aword@db.example.com/tracker");

        Assert.Equal("p@ss:word", result.Password);
    }

    [Fact]
    public void FromUrl_always_checks_the_server_certificate()
    {
        var result = Parse("postgresql://alice:secret@db.example.com/tracker");

        Assert.Equal(SslMode.VerifyFull, result.SslMode);
    }

    // Reads the connection string back, so the tests don't depend on its exact wording.
    private static NpgsqlConnectionStringBuilder Parse(string url) => new(NeonConnection.FromUrl(url));
}
