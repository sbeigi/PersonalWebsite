using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Content;
using PersonalBranding.Api.Identity;
using PersonalBranding.Api.Features;
using PersonalBranding.Api.Infrastructure;

var connectionString = Environment.GetEnvironmentVariable("TEST_DATABASE_CONNECTION");
var databaseSafetyError = FullStackTargetSafety.ValidateDatabaseTarget(
    connectionString,
    Environment.GetEnvironmentVariable("FULLSTACK_TEST_MODE"),
    Environment.GetEnvironmentVariable("FULLSTACK_TEST_APPROVED_REMOTE_HOST"),
    Environment.GetEnvironmentVariable("FULLSTACK_TEST_REMOTE_HOST_APPROVAL"));
if (databaseSafetyError is not null)
{
    Console.Error.WriteLine($"Refusing integration target: {databaseSafetyError}");
    return 2;
}

if (args.Contains("--validate-only", StringComparer.Ordinal))
{
    Console.WriteLine("PASS: integration database target is explicitly authorized.");
    return 0;
}

var safeConnectionString = connectionString!;

var options = new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(safeConnectionString).Options;
await using var db = new AppDbContext(options);
if (!await db.Database.CanConnectAsync())
{
    Console.Error.WriteLine("Integration database is unavailable.");
    return 1;
}

var now = DateTimeOffset.UtcNow;
var suffix = Guid.NewGuid().ToString("N")[..12];
var itemId = Guid.NewGuid();
var userId = Guid.NewGuid();
var password = Environment.GetEnvironmentVariable("FULLSTACK_TEST_PASSWORD") ?? "Local-Only-Integration-Password-42!";
var user = new ReaderUser
{
    Id = userId,
    UserName = $"reader-{suffix}",
    NormalizedUserName = $"READER-{suffix}".ToUpperInvariant(),
    Email = $"reader-{suffix}@example.test",
    NormalizedEmail = $"READER-{suffix}@EXAMPLE.TEST".ToUpperInvariant(),
    EmailConfirmed = true,
    DisplayName = "F0 Integration Reader",
    SecurityStamp = Guid.NewGuid().ToString("N"),
    ConcurrencyStamp = Guid.NewGuid().ToString("N"),
    LockoutEnabled = true
};
user.PasswordHash = new PasswordHasher<ReaderUser>().HashPassword(user, password);

var item = new ContentItem
{
    Id = itemId,
    OwnerId = userId,
    Kind = ContentKind.Article,
    CreatedAt = now,
    UpdatedAt = now,
    Variants =
    [
        new ContentVariant
        {
            Id = Guid.NewGuid(),
            ContentItemId = itemId,
            Locale = "en",
            Slug = $"f0-integration-{suffix}",
            Status = PublicationStatus.Published,
            Title = $"F0 integration article {suffix}",
            Summary = "Disposable PostgreSQL to Next.js integration fixture.",
            Body = "F0 FULL STACK PUBLICATION MARKER",
            SeoTitle = $"F0 integration article {suffix}",
            SeoDescription = "Disposable integration fixture.",
            PublishedAt = now,
            UpdatedAt = now,
            Version = Guid.NewGuid()
        }
    ]
};

db.Users.Add(user);
db.ContentItems.Add(item);
var legacyItem = new ContentItem { Kind = ContentKind.Article, OwnerId = userId, CreatedAt = now, UpdatedAt = now };
var legacyVariant = new ContentVariant
{
    ContentItemId = legacyItem.Id, Locale = "en", Slug = $"legacy-{suffix}", Title = "Modern fixture title",
    Body = "Modern body", SeoTitle = "Modern SEO must survive", AuthorName = "Fixture author", UpdatedAt = now
};
legacyItem.Variants.Add(legacyVariant);
var legacyRevision = new ContentRevision
{
    ContentVariantId = legacyVariant.Id, Version = Guid.NewGuid(), CreatedAt = now.AddMinutes(-1),
    SnapshotJson = JsonSerializer.Serialize(new { legacyVariant.Locale, legacyVariant.Slug, Title = "Legacy fixture title", Body = "Legacy body" })
};
db.ContentItems.Add(legacyItem);
db.ContentRevisions.Add(legacyRevision);
await db.SaveChangesAsync();

Console.WriteLine(JsonSerializer.Serialize(new
{
    username = user.UserName,
    slug = item.Variants.Single().Slug,
    title = item.Variants.Single().Title,
    bodyMarker = "F0 FULL STACK PUBLICATION MARKER",
    legacyId = legacyItem.Id,
    legacyRevisionId = legacyRevision.Id
}));
return 0;
