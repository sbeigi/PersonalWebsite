using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Infrastructure;

namespace PersonalBranding.Api.Features;

/// <summary>Physically removes soft-deleted contact submissions after the configured retention window.</summary>
public sealed class ContactRetentionWorker(IServiceScopeFactory scopeFactory, IConfiguration configuration, ILogger<ContactRetentionWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!configuration.GetValue<bool>("Contact:EnableRetentionCleanup")) return;
        var days = configuration.GetValue("Contact:RetentionDays", 180);
        if (days is < 30 or > 3650) throw new InvalidOperationException("Contact:RetentionDays must be between 30 and 3650.");
        using var timer = new PeriodicTimer(TimeSpan.FromHours(24));
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                await using var scope = scopeFactory.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var cutoff = DateTimeOffset.UtcNow.AddDays(-days);
                var expired = await db.ContactMessages.Where(x => x.DeletedAt != null && x.DeletedAt < cutoff).OrderBy(x => x.DeletedAt).Take(500).ToListAsync(stoppingToken);
                if (expired.Count == 0) continue;
                foreach (var item in expired) db.AuditRecords.Add(new AuditRecord { Action = "contact.retention-purge", EntityType = "contact", EntityId = item.Id.ToString(), CreatedAt = DateTimeOffset.UtcNow });
                db.ContactMessages.RemoveRange(expired);
                await using var tx = await db.Database.BeginTransactionAsync(stoppingToken);
                await db.SaveChangesAsync(stoppingToken);
                await tx.CommitAsync(stoppingToken);
                logger.LogInformation("Purged {Count} expired, previously deleted contact records", expired.Count);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception ex) { logger.LogError(ex, "Contact retention sweep failed"); }
        }
    }
}
