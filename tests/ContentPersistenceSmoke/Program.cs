using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;
using PersonalBranding.Api.Content;
using PersonalBranding.Api.Infrastructure;
using PersonalBranding.Api.Features;
using System.Text.Json;

var jsonOptions = new JsonSerializerOptions(JsonSerializerDefaults.Web);
var explicitNull = JsonSerializer.Deserialize<SharedMetadataRequest>("{\"categoryId\":null,\"seriesId\":null,\"seriesOrder\":null,\"tagIds\":[],\"relatedContentIds\":[]}", jsonOptions);
if (explicitNull is null || explicitNull.CategoryId is not null) throw new Exception("Explicit null was not accepted.");
try { JsonSerializer.Deserialize<SharedMetadataRequest>("{\"seriesId\":null,\"seriesOrder\":null,\"tagIds\":[],\"relatedContentIds\":[]}", jsonOptions); throw new Exception("Omitted nullable field was accepted."); } catch (JsonException) { }

var raw = Environment.GetEnvironmentVariable("TEST_DATABASE_CONNECTION");
if (string.IsNullOrWhiteSpace(raw)) throw new InvalidOperationException("TEST_DATABASE_CONNECTION is required.");
var connection = new NpgsqlConnectionStringBuilder(raw);
if (connection.Database != "personalbranding_test" || connection.Host is not ("localhost" or "127.0.0.1" or "::1") || connection.Pooling)
    throw new InvalidOperationException("Only the disposable loopback personalbranding_test database with pooling disabled is allowed.");
await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(connection.ConnectionString).Options);
var tables = await db.Database.SqlQuery<string>($"""SELECT table_name AS "Value" FROM information_schema.tables WHERE table_schema = 'public'""").ToListAsync();
if (tables.Count != 0) throw new InvalidOperationException("Database must be empty; no existing data may be modified.");
await db.GetService<IMigrator>().MigrateAsync("20261122045500_AddFeaturedOrderAndHeroFields");
var id = Guid.NewGuid(); var variant = Guid.NewGuid(); var version = Guid.NewGuid(); var owner = Guid.NewGuid();
await db.Database.ExecuteSqlInterpolatedAsync($"""INSERT INTO content_items ("Id", "OwnerId", "Kind", "CreatedAt", "UpdatedAt") VALUES ({id}, {owner}, 'Article', now(), now())""");
await db.Database.ExecuteSqlInterpolatedAsync($"""INSERT INTO content_variants ("Id", "ContentItemId", "Locale", "Slug", "Status", "Title", "Body", "UpdatedAt", "Version", "IsFeatured") VALUES ({variant}, {id}, 'en', 'fixture', 'Published', 'Fixture', 'Original', now(), {version}, false)""");
var comment = new Comment { ContentItemId = id, Locale = "en", AuthorId = owner, Body = "Fixture comment", Status = "Approved", CreatedAt = DateTimeOffset.UtcNow };
var media = new MediaAsset { StorageKey = "fixture-key", OriginalFilename = "fixture.pdf", ContentType = "application/pdf", Sha256 = new string('a', 64), Title = "Fixture media", License = "Fixture", Visibility = "Draft", UploadedBy = owner, ResourceContentVariantId = variant, VersionNumber = 1, CreatedAt = DateTimeOffset.UtcNow, UpdatedAt = DateTimeOffset.UtcNow };
var revision = new ContentRevision { ContentVariantId = variant, Version = version, SnapshotJson = "{}", CreatedAt = DateTimeOffset.UtcNow };
db.AddRange(comment, media, revision); await db.SaveChangesAsync(); db.ChangeTracker.Clear();
await db.GetService<IMigrator>().MigrateAsync("20261210130848_ContentDomainModel");
var preserved = await db.ContentVariants.AsNoTracking().SingleAsync(x => x.Id == variant);
if (preserved.ContentItemId != id || preserved.Version != version || preserved.Body != "Original" || preserved.Status != PublicationStatus.Published || preserved.Slug != "fixture") throw new Exception("F0 fixture was not preserved.");
if (!await db.Comments.AnyAsync(x => x.Id == comment.Id && x.ContentItemId == id) || !await db.MediaAssets.AnyAsync(x => x.Id == media.Id && x.ResourceContentVariantId == variant && x.VersionNumber == 1) || !await db.ContentRevisions.AnyAsync(x => x.Id == revision.Id && x.ContentVariantId == variant)) throw new Exception("F0 related fixtures were not preserved.");
var category = new ContentCategory(); var tag = new ContentTag(); var series = new ContentSeries();
await db.Database.ExecuteSqlInterpolatedAsync($"""INSERT INTO "ContentCategory" ("Id") VALUES ({category.Id})""");
await db.Database.ExecuteSqlInterpolatedAsync($"""INSERT INTO "ContentTag" ("Id") VALUES ({tag.Id})""");
await db.Database.ExecuteSqlInterpolatedAsync($"""INSERT INTO "ContentSeries" ("Id") VALUES ({series.Id})""");
db.AddRange(new ContentCategoryTranslation { CategoryId = category.Id, Locale = "en", Name = "Fixture" }, new ContentCategoryTranslation { CategoryId = category.Id, Locale = "fa", Name = "Fixture FA" }, new ContentTagTranslation { TagId = tag.Id, Locale = "en", Name = "Tag" }, new ContentSeriesTranslation { SeriesId = series.Id, Locale = "en", Name = "Series" }, new ContentItemTag { ContentItemId = id, TagId = tag.Id }, new ContentReference { ContentVariantId = variant, Title = "Source", Url = "https://example.test/" });
await db.Database.ExecuteSqlInterpolatedAsync($"""UPDATE content_items SET "CategoryId" = {category.Id}, "SeriesId" = {series.Id}, "SeriesOrder" = 1 WHERE "Id" = {id}""");
var second = new ContentItem { Kind = ContentKind.Project, OwnerId = owner, CreatedAt = DateTimeOffset.UtcNow, UpdatedAt = DateTimeOffset.UtcNow };
await db.Database.ExecuteSqlInterpolatedAsync($"""INSERT INTO content_items ("Id", "OwnerId", "Kind", "CreatedAt", "UpdatedAt") VALUES ({second.Id}, {owner}, 'Project', now(), now())""");
var editedVariant = await db.ContentVariants.SingleAsync(x => x.Id == variant); editedVariant.CoverMediaId = media.Id; editedVariant.AuthorName = "Fixture author";
db.Add(new ContentRelation { SourceContentItemId = id, TargetContentItemId = second.Id, DisplayOrder = 1 }); await db.SaveChangesAsync(); db.ChangeTracker.Clear();
await db.Database.MigrateAsync();
if (!await db.Set<ContentCategory>().AnyAsync(x => x.Id == category.Id && x.Version != Guid.Empty) || !await db.Set<ContentTag>().AnyAsync(x => x.Id == tag.Id && x.Version != Guid.Empty) || !await db.Set<ContentSeries>().AnyAsync(x => x.Id == series.Id && x.Version != Guid.Empty)) throw new Exception("Existing taxonomy versions were not initialized by migration.");
if (!await db.ContentItems.AnyAsync(x => x.Id == id && x.Version != Guid.Empty)) throw new Exception("Existing aggregate version was not initialized by migration.");
if (!await db.Comments.AnyAsync(x => x.Id == comment.Id && x.ContentItemId == id) || !await db.MediaAssets.AnyAsync(x => x.Id == media.Id && x.ResourceContentVariantId == variant && x.VersionNumber == 1) || !await db.ContentRevisions.AnyAsync(x => x.Id == revision.Id && x.ContentVariantId == variant) || !await db.ContentItems.AnyAsync(x => x.Id == id && x.CategoryId == category.Id && x.SeriesId == series.Id && x.SeriesOrder == 1) || !await db.ContentVariants.AnyAsync(x => x.Id == variant && x.Version == version && x.Slug == "fixture" && x.Body == "Original")) throw new Exception("F0 or F1.1A fixtures were not preserved through F1.1B.");
if (!await db.ContentVariants.AnyAsync(x => x.Id == variant && x.CoverMediaId == media.Id && x.AuthorName == "Fixture author") || !await db.Set<ContentRelation>().AnyAsync(x => x.SourceContentItemId == id && x.TargetContentItemId == second.Id)) throw new Exception("Cover or relation was not persisted.");
if (await db.Set<ContentItemTag>().CountAsync() != 1 || await db.Set<ContentReference>().CountAsync() != 1 || await db.Set<ContentCategoryTranslation>().CountAsync() != 2) throw new Exception("Related records were not persisted.");
async Task Reject(string sql, string expected)
{
    try { await db.Database.ExecuteSqlRawAsync(sql); throw new Exception("Expected constraint rejection: " + expected); }
    catch (PostgresException ex) when (ex.SqlState == expected) { }
}
await Reject($"INSERT INTO \"ContentItemTag\" (\"ContentItemId\", \"TagId\") VALUES ('{id}', '{tag.Id}')", PostgresErrorCodes.UniqueViolation);
await Reject($"INSERT INTO \"ContentRelation\" (\"SourceContentItemId\", \"TargetContentItemId\", \"DisplayOrder\") VALUES ('{id}', '{id}', 0)", PostgresErrorCodes.CheckViolation);
await Reject($"UPDATE content_items SET \"CategoryId\" = '{Guid.NewGuid()}' WHERE \"Id\" = '{id}'", PostgresErrorCodes.ForeignKeyViolation);
await Reject($"UPDATE content_items SET \"SeriesOrder\" = NULL WHERE \"Id\" = '{id}'", PostgresErrorCodes.CheckViolation);
var fa = new ContentVariant { ContentItemId = id, Locale = "fa", Slug = "fixture-fa", Title = "FA", Body = "FA body", UpdatedAt = DateTimeOffset.UtcNow };
db.Add(fa); await db.SaveChangesAsync();
var skillGroup = new SkillGroup { ContentVariantId = fa.Id, Name = "Group", DisplayOrder = 0 };
db.AddRange(new HomeContent { ContentVariantId = fa.Id, HeroSubtitle = "Localized" }, new HomeSection { ContentVariantId = fa.Id, Kind = HomeSectionKind.Hero, DisplayOrder = 0, MediaId = media.Id, ImageAlt = "Alt" }, new ProjectDetails { ContentVariantId = variant, Problem = "Problem" }, new ResourceDetails { ContentVariantId = fa.Id, Format = "PDF", Attribution = "Author" }, new CareerEntry { ContentVariantId = fa.Id, Organization = "Org", Role = "Role", DisplayOrder = 0 }, skillGroup, new CredentialEntry { ContentVariantId = fa.Id, Kind = CredentialKind.Education, Title = "Course", DisplayOrder = 0 }, new ProfessionalLink { ContentVariantId = fa.Id, Label = "Link", Url = "https://example.test/", DisplayOrder = 0 });
await db.SaveChangesAsync(); db.Add(new SkillEntry { SkillGroupId = skillGroup.Id, Name = "Skill", DisplayOrder = 0 }); await db.SaveChangesAsync(); db.ChangeTracker.Clear();
if (!await db.Set<HomeContent>().AnyAsync(x => x.ContentVariantId == fa.Id && x.HeroSubtitle == "Localized") || await db.Set<HomeContent>().AnyAsync(x => x.ContentVariantId == variant) || !await db.Set<ProjectDetails>().AnyAsync(x => x.ContentVariantId == variant && x.Problem == "Problem") || !await db.Set<SkillEntry>().AnyAsync(x => x.SkillGroupId == skillGroup.Id)) throw new Exception("Structured localized content was not persisted independently.");
await Reject($"INSERT INTO \"HomeSection\" (\"ContentVariantId\", \"Kind\", \"Visible\", \"DisplayOrder\") VALUES ('{fa.Id}', 'Hero', true, 1)", PostgresErrorCodes.UniqueViolation);
await Reject($"INSERT INTO \"HomeSection\" (\"ContentVariantId\", \"Kind\", \"Visible\", \"DisplayOrder\") VALUES ('{fa.Id}', 'Contact', true, -1)", PostgresErrorCodes.CheckViolation);
await Reject($"INSERT INTO \"SkillEntry\" (\"Id\", \"SkillGroupId\", \"DisplayOrder\", \"Name\") VALUES ('{Guid.NewGuid()}', '{Guid.NewGuid()}', 0, 'Invalid')", PostgresErrorCodes.ForeignKeyViolation);
await Reject($"DELETE FROM \"MediaAssets\" WHERE \"Id\" = '{media.Id}'", PostgresErrorCodes.ForeignKeyViolation);
await db.Database.ExecuteSqlInterpolatedAsync($"""DELETE FROM content_variants WHERE "Id" = {fa.Id}""");
if (await db.Set<HomeContent>().AnyAsync(x => x.ContentVariantId == fa.Id) || await db.Set<HomeSection>().AnyAsync(x => x.ContentVariantId == fa.Id) || await db.Set<SkillEntry>().AnyAsync(x => x.SkillGroupId == skillGroup.Id)) throw new Exception("Variant cascade did not remove structured content.");
// Both contexts read the same original aggregate and update different variants simultaneously.
var rival = new ContentVariant { ContentItemId = id, Locale = "tr", Slug = "concurrency-tr", Title = "Before", Body = "Before", UpdatedAt = DateTimeOffset.UtcNow };
db.Add(rival); await db.SaveChangesAsync(); db.ChangeTracker.Clear();
await using var left = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(connection.ConnectionString).Options);
await using var right = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(connection.ConnectionString).Options);
var leftRow = await left.ContentVariants.Include(x => x.ContentItem).SingleAsync(x => x.Id == variant);
var rightRow = await right.ContentVariants.Include(x => x.ContentItem).SingleAsync(x => x.Id == rival.Id);
var originalAggregate = leftRow.ContentItem.Version;
if (originalAggregate == Guid.Empty || originalAggregate != rightRow.ContentItem.Version) throw new Exception("Contexts did not read the same aggregate version.");
var beforeRevisions = await db.ContentRevisions.CountAsync(); var beforeAudits = await db.AuditRecords.CountAsync();
void Prepare(AppDbContext context, ContentVariant row, string title)
{
    row.Title = title; row.Version = Guid.NewGuid(); row.ContentItem.Version = Guid.NewGuid();
    context.ContentRevisions.Add(new ContentRevision { ContentVariantId = row.Id, Version = row.Version, SnapshotJson = "{}", CreatedAt = DateTimeOffset.UtcNow });
    context.AuditRecords.Add(new AuditRecord { Action = "test.concurrent", EntityType = "content", EntityId = id.ToString(), CreatedAt = DateTimeOffset.UtcNow });
}
Prepare(left, leftRow, "Left won"); Prepare(right, rightRow, "Right won");
async Task<bool> Compete(AppDbContext context) { try { await context.SaveChangesAsync(); return true; } catch (DbUpdateConcurrencyException) { return false; } }
var results = await Task.WhenAll(Compete(left), Compete(right));
if (results.Count(x => x) != 1) throw new Exception("Expected exactly one aggregate winner.");
db.ChangeTracker.Clear();
var newAggregate = await db.ContentItems.AsNoTracking().SingleAsync(x => x.Id == id);
if (newAggregate.Version == originalAggregate || newAggregate.Version == Guid.Empty) throw new Exception("Successful write did not change aggregate version.");
if (await db.ContentRevisions.CountAsync() != beforeRevisions + 1 || await db.AuditRecords.CountAsync() != beforeAudits + 1) throw new Exception("Failed write leaked revision or audit.");
var afterLeft = await db.ContentVariants.AsNoTracking().SingleAsync(x => x.Id == variant);
var afterRight = await db.ContentVariants.AsNoTracking().SingleAsync(x => x.Id == rival.Id);
if (results[0] ? afterLeft.Title != "Left won" || afterRight.Title != "Before" : afterLeft.Title != "Fixture" || afterRight.Title != "Right won") throw new Exception("Failed write leaked content changes.");
await using var stale = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(connection.ConnectionString).Options);
var staleRow = await stale.ContentVariants.SingleAsync(x => x.Id == variant);
await db.Database.ExecuteSqlInterpolatedAsync($"""UPDATE content_variants SET "Version" = {Guid.NewGuid()} WHERE "Id" = {variant}""");
staleRow.Title = "Stale"; staleRow.Version = Guid.NewGuid();
try { await stale.SaveChangesAsync(); throw new Exception("Stale localized version was accepted."); } catch (DbUpdateConcurrencyException) { }
await db.Database.ExecuteSqlInterpolatedAsync($"""UPDATE content_variants SET "Status" = 'Review' WHERE "Id" = {rival.Id}""");
await db.Database.ExecuteSqlInterpolatedAsync($"""UPDATE content_variants SET "Status" = 'Draft' WHERE "Id" = {variant}""");
await db.Database.ExecuteSqlInterpolatedAsync($"""DELETE FROM "ContentRelation" WHERE "SourceContentItemId" = {id} AND "TargetContentItemId" = {second.Id}""");
await using var publishing = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(connection.ConnectionString).Options);
await using var shared = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(connection.ConnectionString).Options);
var publishRow = await publishing.ContentVariants.Include(x => x.ContentItem).SingleAsync(x => x.Id == rival.Id);
var sharedItem = await shared.ContentItems.SingleAsync(x => x.Id == id);
if (publishRow.ContentItem.Version != sharedItem.Version || await shared.ContentVariants.AnyAsync(x => x.ContentItemId == id && x.Status == PublicationStatus.Published)) throw new Exception("Race fixture invalid.");
publishRow.Status = PublicationStatus.Published; publishRow.Version = Guid.NewGuid(); publishRow.ContentItem.Version = Guid.NewGuid();
publishing.AuditRecords.Add(new AuditRecord { Action = "test.publish.race", EntityType = "content", EntityId = id.ToString(), CreatedAt = DateTimeOffset.UtcNow });
sharedItem.Version = Guid.NewGuid(); shared.Add(new ContentRelation { SourceContentItemId = id, TargetContentItemId = second.Id, DisplayOrder = 0 });
shared.AuditRecords.Add(new AuditRecord { Action = "test.shared.race", EntityType = "content", EntityId = id.ToString(), CreatedAt = DateTimeOffset.UtcNow });
var race = await Task.WhenAll(Compete(publishing), Compete(shared));
if (race.Count(x => x) != 1) throw new Exception("Publication and shared write both succeeded or both failed.");
if (await db.AuditRecords.CountAsync(x => x.Action == "test.publish.race" || x.Action == "test.shared.race") != 1 || await db.Set<ContentRelation>().AnyAsync(x => x.SourceContentItemId == id && x.TargetContentItemId == second.Id) != race[1] || await db.ContentVariants.AnyAsync(x => x.Id == rival.Id && x.Status == PublicationStatus.Published) != race[0]) throw new Exception("Race loser left partial relationship, status or audit.");
Console.WriteLine("PASS: F0 and F1.1A upgrade fixtures preserved; structured localized content, constraints, restrict and cascade checked.");
Console.WriteLine("PASS: competing aggregate writes: one succeeds, one conflicts; content, audit and revision remain atomic; stale variant rejected.");
Console.WriteLine("PASS: coordinated publish versus shared mutation: exactly one commits without partial relationship or audit.");
await using var lockA = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(connection.ConnectionString).Options);
await using var lockB = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(connection.ConnectionString).Options);
await using var observer = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(connection.ConnectionString).Options);
await using (var held = await EditorialLock.BeginAsync(lockA, CancellationToken.None))
{
    var changed = await lockA.ContentItems.SingleAsync(x => x.Id == id); var marker = Guid.NewGuid(); changed.Version = marker; await lockA.SaveChangesAsync();
    await using (var probe = await observer.Database.BeginTransactionAsync())
    {
        var acquired = await observer.Database.SqlQuery<bool>($"SELECT pg_try_advisory_xact_lock({EditorialLock.LockId}) AS \"Value\"").SingleAsync();
        if (acquired) throw new Exception("Editorial lock did not exclude a concurrent transaction.");
        await probe.RollbackAsync();
    }
    var waiting = EditorialLock.BeginAsync(lockB, CancellationToken.None);
    await WaitUntilEditorialLockWaits(observer);
    await held.CommitAsync();
    await using var obtained = await waiting;
    var observed = await lockB.ContentItems.AsNoTracking().SingleAsync(x => x.Id == id);
    if (observed.Version != marker) throw new Exception("Lock waiter did not observe committed state.");
    await obtained.RollbackAsync();
}
await using (var held = await EditorialLock.BeginAsync(lockA, CancellationToken.None))
{
    using var cancel = new CancellationTokenSource();
    var waiting = EditorialLock.BeginAsync(lockB, cancel.Token);
    await WaitUntilEditorialLockWaits(observer);
    cancel.Cancel();
    try { await waiting; throw new Exception("Waiting lock did not cancel."); }
    catch (OperationCanceledException) { }
    if (lockB.Database.CurrentTransaction is not null) throw new Exception("Cancelled lock wait left its transaction open.");
    await held.RollbackAsync();
}
await using (var obtained = await EditorialLock.BeginAsync(lockB, CancellationToken.None)) { await obtained.CommitAsync(); }
Console.WriteLine("PASS: transaction advisory lock exclusion, committed-state visibility, commit/rollback release and cancellation cleanup.");

static async Task WaitUntilEditorialLockWaits(AppDbContext observer)
{
    var high = (long)unchecked((uint)(EditorialLock.LockId >> 32));
    var low = (long)unchecked((uint)EditorialLock.LockId);
    for (var attempt = 0; attempt < 500; attempt++)
    {
        var waiting = await observer.Database.SqlQuery<bool>($"""
            SELECT EXISTS (
                SELECT 1 FROM pg_locks
                WHERE locktype = 'advisory' AND objsubid = 1 AND NOT granted
                  AND classid::bigint = {high} AND objid::bigint = {low}
            ) AS "Value"
            """).SingleAsync();
        if (waiting) return;
        await Task.Delay(10);
    }
    throw new TimeoutException("The second transaction did not reach the advisory lock wait state.");
}
