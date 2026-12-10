namespace PersonalBranding.Api.Content;

public enum ContentKind
{
    Page,
    Article,
    Project,
    Resource
}

public enum PublicationStatus
{
    Draft,
    Review,
    Published,
    Archived
}

/// <summary>A stable content identity. Localized, independently published slugs live in variants.</summary>
public sealed class ContentItem
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OwnerId { get; set; }
    public ContentKind Kind { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    public Guid Version { get; set; } = Guid.NewGuid();
    public Guid? CategoryId { get; set; }
    public Guid? SeriesId { get; set; }
    public int? SeriesOrder { get; set; }
    public ICollection<ContentVariant> Variants { get; set; } = new List<ContentVariant>();
}

public sealed class ContentVariant
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ContentItemId { get; set; }
    public ContentItem ContentItem { get; set; } = null!;
    public string Locale { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public PublicationStatus Status { get; set; } = PublicationStatus.Draft;
    public string Title { get; set; } = string.Empty;
    public string? Summary { get; set; }
    public string Body { get; set; } = string.Empty;
    public string? AuthorName { get; set; }
    public Guid? CoverMediaId { get; set; }
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
    public string? ImageAltText { get; set; }
    public bool IsFeatured { get; set; }
    public string? HeroPrimaryActionLabel { get; set; }
    public string? HeroPrimaryActionHref { get; set; }
    public string? HeroSecondaryActionLabel { get; set; }
    public string? HeroSecondaryActionHref { get; set; }
    public int? FeaturedOrder { get; set; }
    public DateTimeOffset? PublishedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    /// <summary>Application-managed optimistic concurrency token.</summary>
    public Guid Version { get; set; } = Guid.NewGuid();
}

public interface ITaxonomyEntity { Guid Id { get; set; } Guid Version { get; set; } }
public interface ITaxonomyTranslation { string Locale { get; set; } string Name { get; set; } }
public sealed class ContentCategory : ITaxonomyEntity { public Guid Id { get; set; } = Guid.NewGuid(); public Guid Version { get; set; } = Guid.NewGuid(); }
public sealed class ContentCategoryTranslation : ITaxonomyTranslation { public Guid CategoryId { get; set; } public string Locale { get; set; } = ""; public string Name { get; set; } = ""; }
public sealed class ContentTag : ITaxonomyEntity { public Guid Id { get; set; } = Guid.NewGuid(); public Guid Version { get; set; } = Guid.NewGuid(); }
public sealed class ContentTagTranslation : ITaxonomyTranslation { public Guid TagId { get; set; } public string Locale { get; set; } = ""; public string Name { get; set; } = ""; }
public sealed class ContentItemTag { public Guid ContentItemId { get; set; } public Guid TagId { get; set; } }
public sealed class ContentSeries : ITaxonomyEntity { public Guid Id { get; set; } = Guid.NewGuid(); public Guid Version { get; set; } = Guid.NewGuid(); }
public sealed class ContentSeriesTranslation : ITaxonomyTranslation { public Guid SeriesId { get; set; } public string Locale { get; set; } = ""; public string Name { get; set; } = ""; }
public sealed class ContentRelation { public Guid SourceContentItemId { get; set; } public Guid TargetContentItemId { get; set; } public int DisplayOrder { get; set; } }
public sealed class ContentReference { public Guid Id { get; set; } = Guid.NewGuid(); public Guid ContentVariantId { get; set; } public string Title { get; set; } = ""; public string Url { get; set; } = ""; public string? Attribution { get; set; } public int DisplayOrder { get; set; } }
