using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using PersonalBranding.Api.Identity;
using PersonalBranding.Api.Features;
using PersonalBranding.Api.Content;

namespace PersonalBranding.Api.Infrastructure;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityDbContext<ReaderUser, ReaderRole, Guid>(options)
{
    public DbSet<ContentItem> ContentItems => Set<ContentItem>();
    public DbSet<ContentVariant> ContentVariants => Set<ContentVariant>();
    public DbSet<UserSession> UserSessions => Set<UserSession>();
    public DbSet<AuditRecord> AuditRecords => Set<AuditRecord>();
    public DbSet<OutboxMessage> OutboxMessages => Set<OutboxMessage>();
    public DbSet<Comment> Comments => Set<Comment>();
    public DbSet<NewsletterSubscriber> NewsletterSubscribers => Set<NewsletterSubscriber>();
    public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();
    public DbSet<CaptchaUse> CaptchaUses => Set<CaptchaUse>();
    public DbSet<NotificationPreference> NotificationPreferences => Set<NotificationPreference>();
    public DbSet<LocalTestMailboxMessage> LocalTestMailbox => Set<LocalTestMailboxMessage>();
    public DbSet<MediaAsset> MediaAssets => Set<MediaAsset>();
    public DbSet<ContentRevision> ContentRevisions => Set<ContentRevision>();
    public DbSet<PageViewEvent> PageViewEvents => Set<PageViewEvent>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.Entity<ReaderUser>().Property(x => x.DisplayName).HasMaxLength(100).IsRequired();
        modelBuilder.Entity<UserSession>().HasKey(x => x.Id);
        modelBuilder.Entity<UserSession>().HasIndex(x => new { x.UserId, x.RevokedAt });
        modelBuilder.Entity<AuditRecord>().HasKey(x => x.Id);
        modelBuilder.Entity<OutboxMessage>().HasKey(x => x.Id);
        modelBuilder.Entity<OutboxMessage>().HasIndex(x => new { x.ProcessedAt, x.CreatedAt });
        modelBuilder.Entity<OutboxMessage>().HasIndex(x => x.IdempotencyKey).IsUnique();
        modelBuilder.Entity<Comment>().HasKey(x => x.Id);
        modelBuilder.Entity<Comment>().HasIndex(x => new { x.ContentItemId, x.Locale, x.Status, x.CreatedAt });
        modelBuilder.Entity<Comment>().Property(x => x.Version).IsConcurrencyToken().IsRequired();
        modelBuilder.Entity<NewsletterSubscriber>().HasKey(x => x.Id);
        modelBuilder.Entity<NewsletterSubscriber>().HasIndex(x => x.EmailHash).IsUnique();
        modelBuilder.Entity<ContactMessage>().HasKey(x => x.Id);
        modelBuilder.Entity<ContactMessage>().HasIndex(x => x.CreatedAt);
        modelBuilder.Entity<CaptchaUse>().HasKey(x => x.Id);
        modelBuilder.Entity<CaptchaUse>().HasIndex(x => x.TokenHash).IsUnique();
        modelBuilder.Entity<NotificationPreference>().HasKey(x => x.UserId);
        modelBuilder.Entity<LocalTestMailboxMessage>().HasKey(x => x.Id);
        modelBuilder.Entity<LocalTestMailboxMessage>().HasIndex(x => x.OutboxMessageId).IsUnique();
        modelBuilder.Entity<MediaAsset>().HasKey(x => x.Id);
        modelBuilder.Entity<MediaAsset>().HasIndex(x => x.StorageKey).IsUnique();
        modelBuilder.Entity<MediaAsset>().HasIndex(x => new { x.Visibility, x.CreatedAt });
        modelBuilder.Entity<MediaAsset>().HasIndex(x => new { x.ResourceContentVariantId, x.VersionNumber }).IsUnique();
        modelBuilder.Entity<MediaAsset>().HasIndex(x => x.PreviousVersionId);
        modelBuilder.Entity<MediaAsset>().Property(x => x.OriginalFilename).HasMaxLength(255).IsRequired();
        modelBuilder.Entity<MediaAsset>().Property(x => x.ContentType).HasMaxLength(100).IsRequired();
        modelBuilder.Entity<MediaAsset>().Property(x => x.Sha256).HasMaxLength(64).IsRequired();
        modelBuilder.Entity<MediaAsset>().Property(x => x.Title).HasMaxLength(240).IsRequired();
        modelBuilder.Entity<MediaAsset>().Property(x => x.AltText).HasMaxLength(500);
        modelBuilder.Entity<MediaAsset>().Property(x => x.License).HasMaxLength(200).IsRequired();
        modelBuilder.Entity<MediaAsset>().Property(x => x.Visibility).HasMaxLength(16).IsRequired();
        modelBuilder.Entity<MediaAsset>().Property(x => x.Version).IsConcurrencyToken().IsRequired();
        modelBuilder.Entity<MediaAsset>().HasOne<ContentVariant>().WithMany().HasForeignKey(x => x.ResourceContentVariantId).OnDelete(DeleteBehavior.SetNull);
        modelBuilder.Entity<ContentRevision>().HasKey(x => x.Id);
        modelBuilder.Entity<ContentRevision>().HasIndex(x => new { x.ContentVariantId, x.CreatedAt });
        modelBuilder.Entity<PageViewEvent>().HasKey(x => x.Id);
        modelBuilder.Entity<PageViewEvent>().HasIndex(x => new { x.ContentVariantId, x.ViewedAt });
        modelBuilder.Entity<PageViewEvent>().HasOne<ContentVariant>().WithMany().HasForeignKey(x => x.ContentVariantId).OnDelete(DeleteBehavior.Cascade);
        var item = modelBuilder.Entity<ContentItem>();
        item.ToTable("content_items");
        item.HasKey(x => x.Id);
        item.Property(x => x.Kind).HasConversion<string>().HasMaxLength(24).IsRequired();
        item.Property(x => x.OwnerId).IsRequired();
        item.Property(x => x.CreatedAt).IsRequired();
        item.Property(x => x.UpdatedAt).IsRequired();

        var variant = modelBuilder.Entity<ContentVariant>();
        variant.ToTable("content_variants");
        variant.HasKey(x => x.Id);
        variant.Property(x => x.Locale).HasMaxLength(8).IsRequired();
        variant.Property(x => x.Slug).HasMaxLength(180).IsRequired();
        variant.Property(x => x.Status).HasConversion<string>().HasMaxLength(24).IsRequired();
        variant.Property(x => x.Title).HasMaxLength(240).IsRequired();
        variant.Property(x => x.Summary).HasMaxLength(1000);
        variant.Property(x => x.Body).IsRequired();
        variant.Property(x => x.SeoTitle).HasMaxLength(240);
        variant.Property(x => x.SeoDescription).HasMaxLength(500);
        variant.Property(x => x.ImageAltText).HasMaxLength(500);
        variant.Property(x => x.HeroPrimaryActionLabel).HasMaxLength(240);
        variant.Property(x => x.HeroPrimaryActionHref).HasMaxLength(500);
        variant.Property(x => x.HeroSecondaryActionLabel).HasMaxLength(240);
        variant.Property(x => x.HeroSecondaryActionHref).HasMaxLength(500);
        variant.Property(x => x.IsFeatured).IsRequired();
        variant.Property(x => x.FeaturedOrder);
        variant.Property(x => x.Version).IsConcurrencyToken().IsRequired();
        variant.HasIndex(x => new { x.Locale, x.Slug }).IsUnique();
        variant.HasIndex(x => new { x.ContentItemId, x.Locale }).IsUnique();
        variant.HasIndex(x => new { x.Locale, x.Status, x.PublishedAt });
        variant.HasOne(x => x.ContentItem).WithMany(x => x.Variants)
            .HasForeignKey(x => x.ContentItemId).OnDelete(DeleteBehavior.Cascade);
    }
}
