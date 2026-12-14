using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Infrastructure;

namespace PersonalBranding.Api.Content;

public static partial class ContentEndpoints
{
    private static async Task<bool> HasUnavailableImages(AppDbContext db, ContentVariant row, CancellationToken ct)
    {
        if (row.CoverMediaId is Guid cover && !await IsPublicImage(db, cover, ct)) return true;
        if (StructureKind(row) != "home") return false;
        var sections = db.Set<HomeSection>().Where(x => x.ContentVariantId == row.Id && x.MediaId.HasValue);
        return await sections.AnyAsync(section => !db.MediaAssets.Any(x => x.Id == section.MediaId
            && x.ArchivedAt == null && x.Visibility == "Public" && x.ResourceContentVariantId == null && x.ContentType.StartsWith("image/")), ct);
    }

    private static async Task<object?> PublicStructured(AppDbContext db, ContentVariant row, CancellationToken ct)
    {
        var structure = await LoadStructured(db, row, ct);
        if (structure is null) return null;
        object? home = null;
        if (structure.Home is { } config)
        {
            var images = config.Sections.Select(x => x.MediaId).OfType<Guid>().Distinct().ToArray();
            var allowed = await db.MediaAssets.AsNoTracking().Where(x => images.Contains(x.Id) && x.ArchivedAt == null
                && x.Visibility == "Public" && x.ResourceContentVariantId == null && x.ContentType.StartsWith("image/"))
                .Select(x => x.Id).ToArrayAsync(ct);
            home = new
            {
                config.HeroSubtitle, config.ProfileIntroduction, config.ContactLabel,
                contactHref = IsSafeUrl(config.ContactHref) ? config.ContactHref : null,
                sections = config.Sections.Where(x => x.Visible).Select(x => new
                {
                    x.Kind, x.ImageAlt,
                    image = x.MediaId is Guid media && allowed.Contains(media) ? $"/api/v1/public/media/{media}" : null
                })
            };
        }

        object? downloads = null;
        if (row.ContentItem.Kind == ContentKind.Resource)
        {
            downloads = await db.MediaAssets.AsNoTracking()
                .Where(x => x.ResourceContentVariantId == row.Id && x.ArchivedAt == null && x.Visibility == "Public")
                .OrderByDescending(x => x.VersionNumber).ThenBy(x => x.Id)
                .Select(x => new { x.Id, x.Title, x.ContentType, x.Size, x.License, x.Sha256, x.VersionNumber,
                    download = $"/api/v1/public/resources/{row.Id}/downloads/{x.Id}" })
                .FirstOrDefaultAsync(ct);
        }
        var about = structure.About is { } aboutData ? aboutData with { Links = aboutData.Links.Where(x => SafeExternalUrl(x.Url)).ToArray() } : null;
        var project = structure.Project is { } p ? new
        {
            p.Context, p.Problem, p.Role, p.Responsibilities, p.Constraints, p.TechnologyStack, p.Architecture,
            p.DecisionsAndTradeoffs, p.ChallengesAndImplementation, p.VerifiedOutcomes, p.LessonsLearned
        } : null;
        return new { home, about, project, structure.Resource, download = downloads };
    }
}
