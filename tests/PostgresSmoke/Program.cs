using Microsoft.EntityFrameworkCore;
using Npgsql;
using PersonalBranding.Api.Infrastructure;

const string expectedDatabaseName = "personalbranding_test";
var rawConnection = Environment.GetEnvironmentVariable("TEST_DATABASE_CONNECTION");
if (string.IsNullOrWhiteSpace(rawConnection))
{
    Console.Error.WriteLine("Set TEST_DATABASE_CONNECTION to a dedicated, disposable PostgreSQL database.");
    return 2;
}

var connection = new NpgsqlConnectionStringBuilder(rawConnection);
if (connection.Database != expectedDatabaseName ||
    connection.Host is not ("localhost" or "127.0.0.1" or "::1") ||
    connection.Pooling)
{
    Console.Error.WriteLine($"Refusing database '{connection.Database}' at '{connection.Host}'. Expected loopback database '{expectedDatabaseName}' with pooling disabled.");
    return 2;
}

var options = new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(connection.ConnectionString).Options;
await using var db = new AppDbContext(options);

if (db.Database.HasPendingModelChanges())
{
    Console.Error.WriteLine("The EF model differs from the latest migration snapshot. Add a migration before PostgreSQL validation.");
    return 1;
}

var existingTables = await db.Database.SqlQuery<string>($"""
    SELECT table_name AS "Value"
    FROM information_schema.tables
    WHERE table_schema = 'public'
    """).ToListAsync();
if (existingTables.Count != 0)
{
    Console.Error.WriteLine("Refusing to run: the test database is not empty. Use a newly created empty database.");
    return 2;
}

var pending = db.Database.GetMigrations().ToArray();
if (pending.Length == 0)
{
    Console.Error.WriteLine("No EF migrations are registered; migration coverage cannot run.");
    return 1;
}

await db.Database.MigrateAsync();
var applied = (await db.Database.GetAppliedMigrationsAsync()).ToArray();
if (!pending.SequenceEqual(applied))
{
    Console.Error.WriteLine($"Expected migrations [{string.Join(", ", pending)}], applied [{string.Join(", ", applied)}].");
    return 1;
}

var tables = await db.Database.SqlQuery<string>($"""
    SELECT table_name AS "Value"
    FROM information_schema.tables
    WHERE table_schema = 'public'
    """).ToListAsync();
foreach (var required in new[] { "content_items", "content_variants", "__EFMigrationsHistory" })
{
    if (!tables.Contains(required, StringComparer.Ordinal))
    {
        Console.Error.WriteLine($"Expected migrated table '{required}' was not found.");
        return 1;
    }
}

Console.WriteLine($"PASS: applied {applied.Length} migration(s) to the dedicated test database; required content tables exist.");
Console.WriteLine("LIMIT: this currently verifies schema/migration only; it does not certify identity, authorization, CAPTCHA, moderation, or other unimplemented flows.");
return 0;
