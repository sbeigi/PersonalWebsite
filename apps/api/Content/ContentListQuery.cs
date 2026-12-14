using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Infrastructure;

namespace PersonalBranding.Api.Content;

public sealed class ContentListQuery
{
    [FromQuery] public int? Page { get; init; }
    [FromQuery] public int? PageSize { get; init; }
    [FromQuery] public string? Search { get; init; }
    [FromQuery] public Guid? CategoryId { get; init; }
    [FromQuery] public Guid? TagId { get; init; }
    [FromQuery] public Guid? SeriesId { get; init; }
    [FromQuery] public bool? Featured { get; init; }

    internal bool TryPage(out int offset, out int limit)
    {
        var page = Page ?? 1;
        limit = PageSize ?? 50;
        var skip = ((long)page - 1) * limit;
        offset = 0;
        if (page < 1 || limit is < 1 or > 100 || skip >= int.MaxValue || Search?.Length > 240) return false;
        offset = (int)skip;
        return true;
    }

    internal IQueryable<ContentVariant> Filter(IQueryable<ContentVariant> query, AppDbContext db)
    {
        if (CategoryId.HasValue) query = query.Where(x => x.ContentItem.CategoryId == CategoryId);
        if (SeriesId.HasValue) query = query.Where(x => x.ContentItem.SeriesId == SeriesId);
        if (TagId.HasValue) query = query.Where(x => db.Set<ContentItemTag>().Any(link => link.ContentItemId == x.ContentItemId && link.TagId == TagId));
        if (Featured.HasValue) query = query.Where(x => x.IsFeatured == Featured);
        if (!string.IsNullOrWhiteSpace(Search))
        {
            var escaped = Search.Trim().Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
            var phrase = $"%{escaped}%";
            query = query.Where(x => EF.Functions.ILike(x.Title, phrase, "\\") || EF.Functions.ILike(x.Summary ?? "", phrase, "\\"));
        }
        return query;
    }
}
