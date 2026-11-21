using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Infrastructure;

namespace PersonalBranding.Api.Features;

/// <summary>Retries provider delivery with a database row lock and deterministic provider idempotency key.</summary>
public sealed class ProviderOutboxWorker(IServiceScopeFactory scopes, ITransactionalEmailDeliveryAdapter adapter, ILogger<ProviderOutboxWorker> logger) : BackgroundService
{
    private const int MaxAttempts = 5;
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!adapter.IsConfigured) { logger.LogWarning("Transactional email provider is not configured; outbox rows remain queued."); return; }
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var now = DateTimeOffset.UtcNow;
                var ids = await db.OutboxMessages.AsNoTracking().Where(x => (x.DeliveryStatus == "Pending" || x.DeliveryStatus == "NotConfigured") && x.ProcessedAt == null && x.Attempts < MaxAttempts && (x.NextAttemptAt == null || x.NextAttemptAt <= now)).OrderBy(x => x.CreatedAt).Select(x => x.Id).Take(20).ToListAsync(stoppingToken);
                foreach (var id in ids) await DeliverOne(db, id, stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException) { logger.LogWarning(ex, "Transactional outbox poll failed; items remain queued for retry."); }
            await Task.Delay(TimeSpan.FromSeconds(2), stoppingToken);
        }
    }

    private async Task DeliverOne(AppDbContext db, Guid id, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        try
        {
            var item = await db.OutboxMessages.FromSqlInterpolated($"SELECT * FROM \"OutboxMessages\" WHERE \"Id\" = {id} FOR UPDATE").SingleOrDefaultAsync(ct);
            if (item is null || item.ProcessedAt is not null || item.DeliveryStatus is not ("Pending" or "NotConfigured")) { await tx.CommitAsync(ct); return; }
            var now = DateTimeOffset.UtcNow;
            if (item.EventType == "CommentReply" && TryGetRecipientUserId(item.Payload, out var recipientId))
            {
                var preference = await db.NotificationPreferences.AsNoTracking().FirstOrDefaultAsync(x => x.UserId == recipientId, ct);
                if (preference is { ReplyNotificationsEnabled: false })
                {
                    item.ProcessedAt = now; item.LastAttemptAt = now; item.DeliveryStatus = "SuppressedByPreference";
                    await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); return;
                }
            }
            var result = await adapter.DeliverAsync(item.Id, item.Recipient, item.EventType, item.Payload, ct);
            if (result.Outcome == EmailDeliveryOutcome.NotConfigured) { item.DeliveryStatus = "NotConfigured"; item.LastError = result.SafeErrorCode; await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); return; }
            item.Attempts++; item.LastAttemptAt = now; item.LastError = result.SafeErrorCode;
            if (result.Outcome == EmailDeliveryOutcome.Delivered)
            {
                item.ProcessedAt = now; item.DeliveryStatus = "Delivered"; item.NextAttemptAt = null;
            }
            else if (result.Outcome == EmailDeliveryOutcome.PermanentFailure || item.Attempts >= MaxAttempts)
            {
                item.ProcessedAt = now; item.DeliveryStatus = "DeadLetter"; item.NextAttemptAt = null;
            }
            else
            {
                item.DeliveryStatus = "Pending"; item.NextAttemptAt = now.AddSeconds(Math.Min(300, Math.Pow(2, item.Attempts)));
            }
            await db.SaveChangesAsync(ct); await tx.CommitAsync(ct);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            await tx.RollbackAsync(ct); await tx.DisposeAsync(); db.ChangeTracker.Clear();
            logger.LogWarning(ex, "Outbox item {OutboxId} could not be completed; it will be retried.", id);
            var retry = await db.OutboxMessages.FirstOrDefaultAsync(x => x.Id == id && x.ProcessedAt == null, ct);
            if (retry is null) return;
            retry.Attempts++; retry.LastAttemptAt = DateTimeOffset.UtcNow; retry.LastError = "delivery_worker_failed";
            if (retry.Attempts >= MaxAttempts) { retry.ProcessedAt = DateTimeOffset.UtcNow; retry.DeliveryStatus = "DeadLetter"; retry.NextAttemptAt = null; }
            else { retry.DeliveryStatus = "Pending"; retry.NextAttemptAt = DateTimeOffset.UtcNow.AddSeconds(Math.Min(300, Math.Pow(2, retry.Attempts))); }
            await db.SaveChangesAsync(ct);
        }
    }

    private static bool TryGetRecipientUserId(string payload, out Guid userId)
    {
        userId = Guid.Empty;
        try { using var document = JsonDocument.Parse(payload); return document.RootElement.TryGetProperty("recipientUserId", out var value) && value.TryGetGuid(out userId); }
        catch (JsonException) { return false; }
    }
}
