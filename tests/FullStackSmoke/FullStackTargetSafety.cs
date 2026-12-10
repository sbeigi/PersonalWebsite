using System.Net;
using Npgsql;

internal static class FullStackTargetSafety
{
    private const string ApprovedDatabaseName = "personalbranding_test";
    private const string RemoteHostApprovalText = "I_APPROVE_THIS_ISOLATED_TEST_DATABASE_HOST";

    public static string? ValidateDatabaseTarget(
        string? rawConnectionString,
        string? testMode,
        string? approvedRemoteHost,
        string? remoteHostApproval)
    {
        if (testMode != "1") return "set FULLSTACK_TEST_MODE=1 to opt in";
        if (string.IsNullOrWhiteSpace(rawConnectionString)) return "TEST_DATABASE_CONNECTION is required";

        NpgsqlConnectionStringBuilder connection;
        try
        {
            connection = new NpgsqlConnectionStringBuilder(rawConnectionString);
        }
        catch (ArgumentException)
        {
            return "TEST_DATABASE_CONNECTION is invalid";
        }

        if (!string.Equals(connection.Database, ApprovedDatabaseName, StringComparison.Ordinal))
            return $"database must be the approved disposable database '{ApprovedDatabaseName}'";
        if (connection.Pooling)
            return "connection pooling must be disabled for disposable integration data";
        if (string.IsNullOrWhiteSpace(connection.Host) || connection.Host.Contains(",", StringComparison.Ordinal))
            return "exactly one database host is required";

        var host = connection.Host.Trim().TrimEnd('.');
        var isLoopback = host.Equals("localhost", StringComparison.OrdinalIgnoreCase) ||
                         IPAddress.TryParse(host, out var address) && IPAddress.IsLoopback(address);
        if (isLoopback) return null;

        if (remoteHostApproval != RemoteHostApprovalText ||
            !string.Equals(approvedRemoteHost?.Trim().TrimEnd('.'), host, StringComparison.OrdinalIgnoreCase))
            return "non-loopback hosts require an exact FULLSTACK_TEST_APPROVED_REMOTE_HOST and explicit approval token";

        return null;
    }
}
