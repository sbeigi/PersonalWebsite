using System.Data;
using System.Security.Claims;
using System.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using PersonalBranding.Api.Features;
using PersonalBranding.Api.Infrastructure;

namespace PersonalBranding.Api.Content;

public sealed record TaxonomyName(string Locale, string Name);
public sealed record TaxonomyWrite(TaxonomyName[] Names);

public static class TaxonomyEndpoints
{
    private static readonly string[] Locales = ["fa", "en", "tr"];
    private const string Root = "/api/v1/admin/taxonomy";

    public static void MapTaxonomyEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup(Root).WithTags("Taxonomy").RequireAuthorization("AdminMfa");
        Map<ContentCategory, ContentCategoryTranslation>(group, "categories", nameof(ContentCategoryTranslation.CategoryId), 120, (x, id) => x.CategoryId = id,
            (db, id) => db.ContentItems.Where(x => x.CategoryId == id));
        Map<ContentTag, ContentTagTranslation>(group, "tags", nameof(ContentTagTranslation.TagId), 120, (x, id) => x.TagId = id,
            (db, id) => db.ContentItems.Where(x => db.Set<ContentItemTag>().Any(tag => tag.ContentItemId == x.Id && tag.TagId == id)));
        Map<ContentSeries, ContentSeriesTranslation>(group, "series", nameof(ContentSeriesTranslation.SeriesId), 240, (x, id) => x.SeriesId = id,
            (db, id) => db.ContentItems.Where(x => x.SeriesId == id));
    }

    private static void Map<TEntity, TTranslation>(RouteGroupBuilder group, string path, string foreignKey, int nameLength,
        Action<TTranslation, Guid> setId, Func<AppDbContext, Guid, IQueryable<ContentItem>> assigned)
        where TEntity : class, ITaxonomyEntity, new()
        where TTranslation : class, ITaxonomyTranslation, new()
    {
        var taxonomy = group.MapGroup($"/{path}");
        taxonomy.MapGet("", (int? page, int? pageSize, AppDbContext db, CancellationToken ct) =>
            List<TEntity, TTranslation>(page ?? 1, pageSize ?? 50, db, foreignKey, ct));
        taxonomy.MapGet("/{id:guid}", (Guid id, AppDbContext db, CancellationToken ct) =>
            Read<TEntity, TTranslation>(id, db, foreignKey, ct));
        taxonomy.MapPost("", (TaxonomyWrite request, ClaimsPrincipal actor, AppDbContext db, CancellationToken ct) =>
            Create<TEntity, TTranslation>(request, actor, db, path, foreignKey, nameLength, setId, ct))
            .RequireRateLimiting("write").AddEndpointFilter<EditorialLockFilter>();
        taxonomy.MapPut("/{id:guid}", (Guid id, TaxonomyWrite request, [FromHeader(Name = "If-Match")] string? match,
            ClaimsPrincipal actor, AppDbContext db, CancellationToken ct) =>
            Update<TEntity, TTranslation>(id, request, match, actor, db, foreignKey, nameLength, setId, assigned(db, id), ct))
            .RequireRateLimiting("write").AddEndpointFilter<EditorialLockFilter>();
        taxonomy.MapDelete("/{id:guid}", (Guid id, [FromHeader(Name = "If-Match")] string? match,
            ClaimsPrincipal actor, AppDbContext db, CancellationToken ct) =>
            Delete<TEntity>(id, match, actor, db, assigned(db, id), ct))
            .RequireRateLimiting("write").AddEndpointFilter<EditorialLockFilter>();
    }

    private static async Task<IResult> List<TEntity, TTranslation>(int page, int pageSize, AppDbContext db, string foreignKey, CancellationToken ct)
        where TEntity : class, ITaxonomyEntity
        where TTranslation : class, ITaxonomyTranslation
    {
        var offset = ((long)page - 1) * pageSize;
        if (page < 1 || pageSize is < 1 or > 100 || offset > int.MaxValue)
            return Results.BadRequest(new { error = "invalid_pagination" });

        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct);
        var rows = await db.Set<TEntity>().AsNoTracking().OrderBy(x => x.Id).Skip((int)offset).Take(pageSize).ToArrayAsync(ct);
        var ids = rows.Select(x => x.Id).ToArray();
        var names = await db.Set<TTranslation>().AsNoTracking().Where(x => ids.Contains(EF.Property<Guid>(x, foreignKey)))
            .OrderBy(x => x.Locale).Select(x => new { Id = EF.Property<Guid>(x, foreignKey), x.Locale, x.Name }).ToArrayAsync(ct);
        await tx.CommitAsync(ct);
        var byId = names.ToLookup(x => x.Id);
        return Results.Ok(rows.Select(x => new { x.Id, x.Version, names = byId[x.Id].Select(n => new TaxonomyName(n.Locale, n.Name)) }));
    }

    private static async Task<IResult> Read<TEntity, TTranslation>(Guid id, AppDbContext db, string foreignKey, CancellationToken ct)
        where TEntity : class, ITaxonomyEntity
        where TTranslation : class, ITaxonomyTranslation
    {
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct);
        var row = await db.Set<TEntity>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
        if (row is null) return Results.NotFound();
        var names = await Translations<TTranslation>(db, foreignKey, id).AsNoTracking()
            .OrderBy(x => x.Locale).Select(x => new TaxonomyName(x.Locale, x.Name)).ToArrayAsync(ct);
        await tx.CommitAsync(ct);
        return Results.Ok(new { row.Id, row.Version, names });
    }

    private static async Task<IResult> Create<TEntity, TTranslation>(TaxonomyWrite request, ClaimsPrincipal actor, AppDbContext db,
        string path, string foreignKey, int nameLength, Action<TTranslation, Guid> setId, CancellationToken ct)
        where TEntity : class, ITaxonomyEntity, new()
        where TTranslation : class, ITaxonomyTranslation, new()
    {
        if (!Valid(request, nameLength)) return Invalid(nameLength);
        var row = new TEntity();
        var names = Normalize(request);
        if (await HasDuplicate<TTranslation>(db, foreignKey, row.Id, names, ct)) return Conflict("duplicate_name");
        db.Add(row);
        ReplaceNames(db, row.Id, names, [], setId);
        db.AuditRecords.Add(Audit(actor, "taxonomy.create", row.Id, DateTimeOffset.UtcNow));
        return await Save(db, Results.Created($"{Root}/{path}/{row.Id}", new { row.Id, row.Version }), ct);
    }

    private static async Task<IResult> Update<TEntity, TTranslation>(Guid id, TaxonomyWrite request, string? match, ClaimsPrincipal actor,
        AppDbContext db, string foreignKey, int nameLength, Action<TTranslation, Guid> setId, IQueryable<ContentItem> assigned, CancellationToken ct)
        where TEntity : class, ITaxonomyEntity
        where TTranslation : class, ITaxonomyTranslation, new()
    {
        if (!TryVersion(match, out var expected)) return Results.StatusCode(428);
        if (!Valid(request, nameLength)) return Invalid(nameLength);
        var row = await db.Set<TEntity>().SingleOrDefaultAsync(x => x.Id == id, ct);
        if (row is null) return Results.NotFound();
        if (row.Version != expected) return Conflict("version_conflict");

        var affected = db.ContentVariants.Where(x => assigned.Any(item => item.Id == x.ContentItemId));
        if (await affected.AnyAsync(x => x.Status == PublicationStatus.Published, ct)) return Conflict("published_content_exists");
        var current = await Translations<TTranslation>(db, foreignKey, id).ToArrayAsync(ct);
        var names = Normalize(request);
        var changed = names.Where(n => !current.Any(old => old.Locale == n.Locale && old.Name == n.Name));
        if (await HasDuplicate<TTranslation>(db, foreignKey, id, changed, ct)) return Conflict("duplicate_name");

        ReplaceNames(db, id, names, current, setId);
        row.Version = Guid.NewGuid();
        var now = DateTimeOffset.UtcNow;
        foreach (var item in await assigned.ToListAsync(ct))
        {
            item.Version = Guid.NewGuid();
            item.UpdatedAt = now;
        }
        var reviews = await affected.Where(x => x.Status == PublicationStatus.Review).ToListAsync(ct);
        foreach (var variant in reviews)
        {
            variant.Status = PublicationStatus.Draft;
            variant.Version = Guid.NewGuid();
            variant.UpdatedAt = now;
        }
        db.AuditRecords.Add(Audit(actor, "taxonomy.update", id, now));
        return await Save(db, Results.Ok(new { row.Id, row.Version }), ct, reviews, actor, now);
    }

    private static async Task<IResult> Delete<TEntity>(Guid id, string? match, ClaimsPrincipal actor,
        AppDbContext db, IQueryable<ContentItem> assigned, CancellationToken ct)
        where TEntity : class, ITaxonomyEntity
    {
        if (!TryVersion(match, out var expected)) return Results.StatusCode(428);
        var row = await db.Set<TEntity>().SingleOrDefaultAsync(x => x.Id == id, ct);
        if (row is null) return Results.NotFound();
        if (row.Version != expected) return Conflict("version_conflict");
        if (await assigned.AnyAsync(ct)) return Conflict("taxonomy_referenced");
        // The translation foreign keys already cascade on identity deletion.
        db.Remove(row);
        db.AuditRecords.Add(Audit(actor, "taxonomy.delete", id, DateTimeOffset.UtcNow));
        return await Save(db, Results.NoContent(), ct);
    }

    private static IQueryable<T> Translations<T>(AppDbContext db, string key, Guid id) where T : class, ITaxonomyTranslation =>
        db.Set<T>().Where(x => EF.Property<Guid>(x, key) == id);

    private static async Task<bool> HasDuplicate<T>(AppDbContext db, string key, Guid id, IEnumerable<TaxonomyName> names,
        CancellationToken ct) where T : class, ITaxonomyTranslation
    {
        foreach (var name in names)
            if (await db.Set<T>().AnyAsync(x => EF.Property<Guid>(x, key) != id && x.Locale == name.Locale && x.Name == name.Name, ct))
                return true;
        return false;
    }

    private static void ReplaceNames<T>(AppDbContext db, Guid id, TaxonomyName[] names, T[] current, Action<T, Guid> setId)
        where T : class, ITaxonomyTranslation, new()
    {
        foreach (var translation in current)
            if (!names.Any(n => n.Locale == translation.Locale)) db.Remove(translation);
        foreach (var name in names)
        {
            var translation = current.SingleOrDefault(x => x.Locale == name.Locale);
            if (translation is null)
            {
                translation = new T { Locale = name.Locale, Name = name.Name };
                setId(translation, id);
                db.Add(translation);
            }
            else translation.Name = name.Name;
        }
    }

    private static bool Valid(TaxonomyWrite request, int length) =>
        request.Names is { Length: > 0 and <= 3 }
        && request.Names.All(x => x is not null && Locales.Contains(x.Locale)
            && !string.IsNullOrWhiteSpace(x.Name) && x.Name.Trim().Length <= length)
        && request.Names.Select(x => x.Locale).Distinct().Count() == request.Names.Length;

    private static TaxonomyName[] Normalize(TaxonomyWrite request) =>
        request.Names.Select(x => x with { Name = x.Name.Trim() }).ToArray();

    private static bool TryVersion(string? value, out Guid version) =>
        Guid.TryParse(value?.Trim('"'), out version) && version != Guid.Empty;

    private static IResult Invalid(int length) => Results.ValidationProblem(new Dictionary<string, string[]>
    {
        ["names"] = [$"Provide one name of at most {length} characters per supported locale."]
    });

    private static IResult Conflict(string error) => Results.Conflict(new { error });

    private static async Task<IResult> Save(AppDbContext db, IResult success, CancellationToken ct,
        IReadOnlyCollection<ContentVariant>? rows = null, ClaimsPrincipal? actor = null, DateTimeOffset at = default)
    {
        try
        {
            if (rows is null) await db.SaveChangesAsync(ct);
            else await ContentSnapshots.Save(db, rows, actor!, at, ct);
        }
        catch (DbUpdateConcurrencyException) { return Conflict("version_conflict"); }
        catch (DbUpdateException e) when (e.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation,
            ConstraintName: "IX_ContentCategoryTranslation_Locale_Name" or "IX_ContentTagTranslation_Locale_Name"
        }) { return Conflict("duplicate_name"); }
        catch (DbUpdateException e) when (e.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.ForeignKeyViolation,
            ConstraintName: "FK_content_items_ContentCategory_CategoryId" or "FK_content_items_ContentSeries_SeriesId" or "FK_ContentItemTag_ContentTag_TagId"
        }) { return Conflict("taxonomy_referenced"); }
        return success;
    }

    private static AuditRecord Audit(ClaimsPrincipal actor, string action, Guid id, DateTimeOffset now) => new()
    {
        ActorId = Guid.TryParse(actor.FindFirstValue(ClaimTypes.NameIdentifier), out var actorId) ? actorId : null,
        Action = action, EntityType = "taxonomy", EntityId = id.ToString(), CreatedAt = now
    };
}
