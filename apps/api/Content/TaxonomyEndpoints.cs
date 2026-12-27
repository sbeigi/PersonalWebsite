using System.Security.Claims;
using System.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using PersonalBranding.Api.Features;
using PersonalBranding.Api.Infrastructure;

namespace PersonalBranding.Api.Content;

public sealed record TaxonomyName(string Locale, string Name);
public sealed record TaxonomyWrite(Guid Version, TaxonomyName[] Names);

public static class TaxonomyEndpoints
{
    private static readonly string[] Locales = ["fa", "en", "tr"];

    public static void MapTaxonomyEndpoints(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/v1/admin/taxonomy").WithTags("Taxonomy");
        Map<ContentCategory, ContentCategoryTranslation>(group, "categories", nameof(ContentCategoryTranslation.CategoryId), 120,
            "IX_ContentCategoryTranslation_Locale_Name", "FK_content_items_ContentCategory_CategoryId",
            (id, locale, name) => new ContentCategoryTranslation { CategoryId = id, Locale = locale, Name = name },
            (id, db, ct) => db.ContentItems.AnyAsync(x => x.CategoryId == id, ct));
        Map<ContentTag, ContentTagTranslation>(group, "tags", nameof(ContentTagTranslation.TagId), 120,
            "IX_ContentTagTranslation_Locale_Name", "FK_ContentItemTag_ContentTag_TagId",
            (id, locale, name) => new ContentTagTranslation { TagId = id, Locale = locale, Name = name },
            (id, db, ct) => db.Set<ContentItemTag>().AnyAsync(x => x.TagId == id, ct));
        Map<ContentSeries, ContentSeriesTranslation>(group, "series", nameof(ContentSeriesTranslation.SeriesId), 240,
            null, "FK_content_items_ContentSeries_SeriesId",
            (id, locale, name) => new ContentSeriesTranslation { SeriesId = id, Locale = locale, Name = name },
            (id, db, ct) => db.ContentItems.AnyAsync(x => x.SeriesId == id, ct));
    }

    private static void Map<TEntity, TTranslation>(
        RouteGroupBuilder group,
        string path,
        string ownerIdProperty,
        int maxNameLength,
        string? uniqueNameConstraint,
        string referenceConstraint,
        Func<Guid, string, string, TTranslation> createTranslation,
        Func<Guid, AppDbContext, CancellationToken, Task<bool>> isReferenced)
        where TEntity : class, ITaxonomyEntity, new()
        where TTranslation : class, ITaxonomyTranslation
    {
        group.MapGet($"/{path}", (int? page, int? pageSize, AppDbContext db, CancellationToken ct) =>
                List<TEntity, TTranslation>(page, pageSize, db, ownerIdProperty, ct))
            .RequireAuthorization("AdminMfa");
        group.MapGet($"/{path}/{{id:guid}}", (Guid id, AppDbContext db, CancellationToken ct) =>
                Read<TEntity, TTranslation>(id, db, ownerIdProperty, ct))
            .RequireAuthorization("AdminMfa");
        group.MapPost($"/{path}", (TaxonomyWrite req, ClaimsPrincipal actor, AppDbContext db, CancellationToken ct) =>
                Create<TEntity, TTranslation>(path, req, actor, db, maxNameLength, uniqueNameConstraint, createTranslation, ct))
            .RequireAuthorization("AdminMfa").RequireRateLimiting("write").AddEndpointFilter<EditorialLockFilter>();
        group.MapPut($"/{path}/{{id:guid}}", (Guid id, TaxonomyWrite req, [FromHeader(Name = "If-Match")] string? match, ClaimsPrincipal actor, AppDbContext db, CancellationToken ct) =>
                Update<TEntity, TTranslation>(id, req, match, actor, db, ownerIdProperty, maxNameLength, uniqueNameConstraint, referenceConstraint, createTranslation, ct))
            .RequireAuthorization("AdminMfa").RequireRateLimiting("write").AddEndpointFilter<EditorialLockFilter>();
        group.MapDelete($"/{path}/{{id:guid}}", (Guid id, [FromHeader(Name = "If-Match")] string? match, ClaimsPrincipal actor, AppDbContext db, CancellationToken ct) =>
                Delete<TEntity>(id, match, actor, db, referenceConstraint, isReferenced, ct))
            .RequireAuthorization("AdminMfa").RequireRateLimiting("write").AddEndpointFilter<EditorialLockFilter>();
    }

    private static async Task<IResult> List<TEntity, TTranslation>(int? page, int? pageSize, AppDbContext db, string ownerIdProperty, CancellationToken ct)
        where TEntity : class, ITaxonomyEntity
        where TTranslation : class, ITaxonomyTranslation
    {
        var effectivePage = page ?? 1;
        var effectivePageSize = pageSize ?? 50;
        if (effectivePage < 1 || effectivePageSize is < 1 or > 100)
            return InvalidPagination();
        var offset = ((long)effectivePage - 1) * effectivePageSize;
        if (offset > int.MaxValue)
            return InvalidPagination();

        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct);
        var rows = await db.Set<TEntity>().AsNoTracking()
            .OrderBy(x => x.Id)
            .Skip((int)offset)
            .Take(effectivePageSize)
            .ToListAsync(ct);
        var ids = rows.Select(x => x.Id).ToArray();
        var names = await db.Set<TTranslation>().AsNoTracking()
            .Where(x => ids.Contains(EF.Property<Guid>(x, ownerIdProperty)))
            .OrderBy(x => EF.Property<Guid>(x, ownerIdProperty))
            .ThenBy(x => x.Locale)
            .Select(x => new { OwnerId = EF.Property<Guid>(x, ownerIdProperty), x.Locale, x.Name })
            .ToListAsync(ct);
        await transaction.CommitAsync(ct);

        return Results.Ok(rows.Select(row => new
        {
            id = row.Id,
            version = row.Version,
            names = names.Where(name => name.OwnerId == row.Id).Select(name => new { name.Locale, name.Name })
        }));
    }

    private static async Task<IResult> Read<TEntity, TTranslation>(Guid id, AppDbContext db, string ownerIdProperty, CancellationToken ct)
        where TEntity : class, ITaxonomyEntity
        where TTranslation : class, ITaxonomyTranslation
    {
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct);
        var row = await db.Set<TEntity>().AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct);
        if (row is null)
            return Results.NotFound();

        var names = await db.Set<TTranslation>().AsNoTracking()
            .Where(x => EF.Property<Guid>(x, ownerIdProperty) == id)
            .OrderBy(x => x.Locale)
            .Select(x => new { x.Locale, x.Name })
            .ToListAsync(ct);
        await transaction.CommitAsync(ct);
        return Results.Ok(new { id = row.Id, version = row.Version, names });
    }

    private static async Task<IResult> Create<TEntity, TTranslation>(
        string path,
        TaxonomyWrite? request,
        ClaimsPrincipal actor,
        AppDbContext db,
        int maxNameLength,
        string? uniqueNameConstraint,
        Func<Guid, string, string, TTranslation> createTranslation,
        CancellationToken ct)
        where TEntity : class, ITaxonomyEntity, new()
        where TTranslation : class, ITaxonomyTranslation
    {
        if (!Valid(request, maxNameLength))
            return Invalid(maxNameLength);

        var row = new TEntity();
        db.Add(row);
        foreach (var name in request!.Names)
            db.Add(createTranslation(row.Id, name.Locale, name.Name.Trim()));
        db.AuditRecords.Add(Audit(actor, "taxonomy.create", row.Id));

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException ex) when (IsNameConflict(ex, uniqueNameConstraint))
        {
            return DuplicateName();
        }

        return Results.Created($"/api/v1/admin/taxonomy/{path}/{row.Id}", new { id = row.Id, version = row.Version });
    }

    private static async Task<IResult> Update<TEntity, TTranslation>(
        Guid id,
        TaxonomyWrite? request,
        string? match,
        ClaimsPrincipal actor,
        AppDbContext db,
        string ownerIdProperty,
        int maxNameLength,
        string? uniqueNameConstraint,
        string referenceConstraint,
        Func<Guid, string, string, TTranslation> createTranslation,
        CancellationToken ct)
        where TEntity : class, ITaxonomyEntity
        where TTranslation : class, ITaxonomyTranslation
    {
        if (!Guid.TryParse(match?.Trim('"'), out var expected) || expected == Guid.Empty)
            return Results.StatusCode(StatusCodes.Status428PreconditionRequired);
        if (!Valid(request, maxNameLength))
            return Invalid(maxNameLength);

        var row = await db.Set<TEntity>().FirstOrDefaultAsync(x => x.Id == id, ct);
        if (row is null)
            return Results.NotFound();
        if (row.Version != expected)
            return Results.Conflict(new { error = "version_conflict" });

        var affected = await Affected<TEntity>(id, db, ct);
        if (affected.Any(x => x.Status == PublicationStatus.Published))
            return Results.Conflict(new { error = "published_content_exists" });

        var current = await db.Set<TTranslation>()
            .Where(x => EF.Property<Guid>(x, ownerIdProperty) == id)
            .ToDictionaryAsync(x => x.Locale, ct);
        var requested = request!.Names.ToDictionary(x => x.Locale, StringComparer.Ordinal);
        foreach (var translation in current.Values)
        {
            if (requested.TryGetValue(translation.Locale, out var replacement))
                translation.Name = replacement.Name.Trim();
            else
                db.Remove(translation);
        }
        foreach (var name in request.Names.Where(x => !current.ContainsKey(x.Locale)))
            db.Add(createTranslation(id, name.Locale, name.Name.Trim()));

        var now = DateTimeOffset.UtcNow;
        row.Version = Guid.NewGuid();
        await Invalidate(affected, actor, db, now, ct);
        db.AuditRecords.Add(Audit(actor, "taxonomy.update", id));

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            return Results.Conflict(new { error = "version_conflict" });
        }
        catch (DbUpdateException ex) when (IsNameConflict(ex, uniqueNameConstraint))
        {
            return DuplicateName();
        }
        catch (DbUpdateException ex) when (IsReferenceConflict(ex, referenceConstraint))
        {
            return Results.Conflict(new { error = "reference_changed" });
        }

        return Results.Ok(new { id, version = row.Version });
    }

    private static async Task<IResult> Delete<TEntity>(
        Guid id,
        string? match,
        ClaimsPrincipal actor,
        AppDbContext db,
        string referenceConstraint,
        Func<Guid, AppDbContext, CancellationToken, Task<bool>> isReferenced,
        CancellationToken ct)
        where TEntity : class, ITaxonomyEntity
    {
        if (!Guid.TryParse(match?.Trim('"'), out var expected) || expected == Guid.Empty)
            return Results.StatusCode(StatusCodes.Status428PreconditionRequired);

        var row = await db.Set<TEntity>().FirstOrDefaultAsync(x => x.Id == id, ct);
        if (row is null)
            return Results.NotFound();
        if (row.Version != expected)
            return Results.Conflict(new { error = "version_conflict" });

        if (await isReferenced(id, db, ct))
            return Results.Conflict(new { error = "taxonomy_referenced" });
        var affected = await Affected<TEntity>(id, db, ct);
        if (affected.Count > 0)
            return Results.Conflict(new { error = "taxonomy_referenced" });

        db.Remove(row);
        var now = DateTimeOffset.UtcNow;
        await Invalidate(affected, actor, db, now, ct);
        db.AuditRecords.Add(Audit(actor, "taxonomy.delete", id));
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            return Results.Conflict(new { error = "version_conflict" });
        }
        catch (DbUpdateException ex) when (IsReferenceConflict(ex, referenceConstraint))
        {
            return Results.Conflict(new { error = "taxonomy_referenced" });
        }

        return Results.NoContent();
    }

    private static bool Valid(TaxonomyWrite? request, int maxNameLength) =>
        request?.Names is { Length: > 0 and <= 3 } &&
        request.Names.All(x => x is not null && Locales.Contains(x.Locale, StringComparer.Ordinal) &&
                               !string.IsNullOrWhiteSpace(x.Name) && x.Name.Trim().Length <= maxNameLength) &&
        request.Names.Select(x => x.Locale).Distinct(StringComparer.Ordinal).Count() == request.Names.Length;

    private static IResult Invalid(int maxNameLength) => Results.ValidationProblem(new Dictionary<string, string[]>
    {
        ["names"] = [$"Provide one to three unique non-empty names for fa, en, or tr; each name must be at most {maxNameLength} characters."]
    });

    private static IResult InvalidPagination() => Results.BadRequest(new { error = "invalid_pagination" });
    private static IResult DuplicateName() => Results.Conflict(new { error = "duplicate_name" });

    private static bool IsNameConflict(DbUpdateException exception, string? expectedConstraint) =>
        expectedConstraint is not null && exception.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation,
            ConstraintName: var constraint
        } && constraint == expectedConstraint;

    private static bool IsReferenceConflict(DbUpdateException exception, string? referenceConstraint) =>
        exception.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.ForeignKeyViolation,
            ConstraintName: var constraint
        } && (referenceConstraint is null || constraint == referenceConstraint);

    private static AuditRecord Audit(ClaimsPrincipal principal, string action, Guid id) => new()
    {
        ActorId = Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var actor) ? actor : null,
        Action = action,
        EntityType = "taxonomy",
        EntityId = id.ToString(),
        CreatedAt = DateTimeOffset.UtcNow
    };

    private static async Task<List<ContentVariant>> Affected<TEntity>(Guid id, AppDbContext db, CancellationToken ct)
        where TEntity : class
    {
        if (typeof(TEntity) == typeof(ContentCategory))
            return await db.ContentVariants.Where(variant => variant.ContentItem.CategoryId == id).ToListAsync(ct);
        if (typeof(TEntity) == typeof(ContentSeries))
            return await db.ContentVariants.Where(variant => variant.ContentItem.SeriesId == id).ToListAsync(ct);
        return await db.ContentVariants.Where(variant => db.Set<ContentItemTag>()
            .Any(tag => tag.ContentItemId == variant.ContentItemId && tag.TagId == id)).ToListAsync(ct);
    }

    private static async Task Invalidate(List<ContentVariant> rows, ClaimsPrincipal actor, AppDbContext db, DateTimeOffset now, CancellationToken ct)
    {
        var ids = rows.Select(row => row.ContentItemId).Distinct().ToArray();
        var items = await db.ContentItems.Where(item => ids.Contains(item.Id)).ToListAsync(ct);
        foreach (var item in items)
        {
            item.Version = Guid.NewGuid();
            item.UpdatedAt = now;
        }

        foreach (var variant in rows.Where(row => row.Status == PublicationStatus.Review))
        {
            variant.Status = PublicationStatus.Draft;
            variant.Version = Guid.NewGuid();
            variant.UpdatedAt = now;
            db.ContentRevisions.Add(new ContentRevision
            {
                ContentVariantId = variant.Id,
                Version = variant.Version,
                EditedBy = Guid.TryParse(actor.FindFirstValue(ClaimTypes.NameIdentifier), out var editor) ? editor : null,
                SnapshotJson = System.Text.Json.JsonSerializer.Serialize(new
                {
                    variant.Locale,
                    variant.Slug,
                    status = variant.Status.ToString(),
                    variant.Title,
                    variant.Summary,
                    variant.Body,
                    variant.SeoTitle,
                    variant.SeoDescription,
                    variant.ImageAltText,
                    variant.IsFeatured,
                    variant.FeaturedOrder,
                    variant.HeroPrimaryActionLabel,
                    variant.HeroPrimaryActionHref,
                    variant.HeroSecondaryActionLabel,
                    variant.HeroSecondaryActionHref,
                    variant.PublishedAt
                }),
                CreatedAt = now
            });
        }
    }
}
