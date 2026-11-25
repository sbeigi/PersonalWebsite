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
