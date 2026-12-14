using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Content;
using PersonalBranding.Api.Infrastructure;

namespace PersonalBranding.Api.Features;

public sealed record PageViewRequest(string Kind, string Locale, string Slug);

public static class AnalyticsEndpoints
{
    public static void MapAnalyticsEndpoints(this IEndpointRouteBuilder routes)
    {
        var api = routes.MapGroup("/api/v1").WithTags("Analytics and SEO");
        api.MapPost("/analytics/page-view", RecordPageView).AllowAnonymous().RequireRateLimiting("write");
        api.MapGet("/admin/analytics/summary", Summary).RequireAuthorization("AdminMfa");
        api.MapGet("/admin/seo", SeoInventory).RequireAuthorization("AdminMfa");
    }

    private static async Task<IResult> RecordPageView(PageViewRequest req, AppDbContext db, CancellationToken ct)
    {
        if (!Enum.TryParse<ContentKind>(req.Kind, true, out var kind) || !new[] { "fa", "en", "tr" }.Contains(req.Locale, StringComparer.Ordinal) || string.IsNullOrWhiteSpace(req.Slug) || req.Slug.Length > 180)
            return Results.BadRequest(new { error = "invalid_page_reference" });
        var variantId = await db.ContentVariants.AsNoTracking().Where(x => x.ContentItem.Kind == kind && x.Locale == req.Locale && x.Slug == req.Slug && x.Status == PublicationStatus.Published).Select(x => (Guid?)x.Id).FirstOrDefaultAsync(ct);
        if (variantId is null) return Results.NotFound();
        db.PageViewEvents.Add(new PageViewEvent { ContentVariantId = variantId.Value, ViewedAt = DateTimeOffset.UtcNow });
        await db.SaveChangesAsync(ct);
        return Results.NoContent();
    }

    private static async Task<IResult> Summary(DateOnly? from, DateOnly? to, AppDbContext db, HttpContext ctx, CancellationToken ct)
    {
        ctx.Response.Headers.CacheControl = "no-store";
        var end = to ?? DateOnly.FromDateTime(DateTime.UtcNow);
        var start = from ?? end.AddDays(-29);
        if (start > end || end.DayNumber - start.DayNumber > 89) return Results.BadRequest(new { error = "date_range_must_be_1_to_90_days" });
        var fromUtc = new DateTimeOffset(start.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc));
        var untilUtc = new DateTimeOffset(end.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc));
        var pageViews = db.PageViewEvents.AsNoTracking().Where(x => x.ViewedAt >= fromUtc && x.ViewedAt < untilUtc)
            .GroupBy(x => x.ContentVariantId)
            .Select(g => new { ContentVariantId = g.Key, ObservedPageViews = g.LongCount() })
            .OrderByDescending(x => x.ObservedPageViews).Take(500);
        var rows = await (from view in pageViews
            join variant in db.ContentVariants.AsNoTracking() on view.ContentVariantId equals variant.Id
            select new
            {
                contentVariantId = view.ContentVariantId,
                kind = variant.ContentItem.Kind.ToString(),
                variant.Locale,
                variant.Slug,
                variant.Title,
                observedPageViews = view.ObservedPageViews
            }).ToListAsync(ct);
        return Results.Ok(new { from = start, to = end, metric = "observed_page_view_events_not_unique_visitors", items = rows });
    }

    private static async Task<IResult> SeoInventory(AppDbContext db, HttpContext ctx, CancellationToken ct)
    {
        ctx.Response.Headers.CacheControl = "no-store";
        var items = await db.ContentVariants.AsNoTracking().Where(x => x.Status == PublicationStatus.Published)
            .OrderBy(x => x.Locale).ThenBy(x => x.Slug)
            .Select(x => new { x.ContentItemId, kind = x.ContentItem.Kind.ToString(), x.Locale, x.Slug, x.Title, x.SeoTitle, x.SeoDescription, x.PublishedAt, x.Version })
            .Take(1000).ToListAsync(ct);
        return Results.Ok(new { items });
    }
}
