using Npgsql;

namespace DailyTracker.Api.Data;

public static class NeonConnection
{
    // Neon gives us one address: postgresql://user:password@host/database?options
    // Npgsql, the .NET driver for PostgreSQL, wants "Host=...;Username=...;Password=..." instead.
    public static string FromUrl(string url)
    {
        var uri = new Uri(url);
        var userInfo = uri.UserInfo.Split(':', 2);

        return new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            // -1 means the address names no port, so use PostgreSQL's usual one.
            Port = uri.Port == -1 ? 5432 : uri.Port,
            Database = uri.AbsolutePath.TrimStart('/'),
            // Special characters are percent-encoded inside an address, so decode them.
            Username = Uri.UnescapeDataString(userInfo[0]),
            Password = Uri.UnescapeDataString(userInfo[1]),
            // Encrypt the connection and check that the server really is Neon.
            SslMode = SslMode.VerifyFull,
            ChannelBinding = ChannelBinding.Require,
        }.ConnectionString;
    }
}
