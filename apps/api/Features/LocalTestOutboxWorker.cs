using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Infrastructure;

namespace PersonalBranding.Api.Features;

/// <summary>Explicit local/test mailbox sink. It stores a copy in the database and sends no external messages.</summary>
public sealed class LocalTestOutboxWorker(IServiceScopeFactory scopes, ILogger<LocalTestOutboxWorker> logger, IConfiguration config) : BackgroundService
{
    private const int MaxAttempts = 5;
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var now = DateTimeOffset.UtcNow;
                var pendingIds = await db.OutboxMessages.AsNoTracking().Where(x => x.DeliveryStatus == "Pending" && x.ProcessedAt == null && x.Attempts < MaxAttempts && (x.NextAttemptAt == null || x.NextAttemptAt <= now)).OrderBy(x => x.CreatedAt).Select(x => x.Id).Take(20).ToListAsync(stoppingToken);
                foreach (var id in pendingIds)
                {
                    await using var tx = await db.Database.BeginTransactionAsync(stoppingToken);
                    OutboxMessage? entry = null;
                    try
                    {
                        entry = await db.OutboxMessages.FromSqlInterpolated($"SELECT * FROM \"OutboxMessages\" WHERE \"Id\" = {id} FOR UPDATE").SingleOrDefaultAsync(stoppingToken);
                        if (entry is null || entry.ProcessedAt is not null || entry.DeliveryStatus != "Pending") { await tx.CommitAsync(stoppingToken); continue; }
                        if (entry.EventType == "CommentReply" && TryGetRecipientUserId(entry.Payload, out var recipientId))
                        {
                            var preference = await db.NotificationPreferences.AsNoTracking().FirstOrDefaultAsync(x => x.UserId == recipientId, stoppingToken);
                            if (preference is { ReplyNotificationsEnabled: false })
                            {
                                entry.ProcessedAt = now; entry.LastAttemptAt = now; entry.DeliveryStatus = "SuppressedByPreference";
                                await db.SaveChangesAsync(stoppingToken); await tx.CommitAsync(stoppingToken); continue;
                            }
                        }
                        var exists = await db.LocalTestMailbox.AnyAsync(x => x.OutboxMessageId == entry.Id, stoppingToken);
                        if (!exists) db.LocalTestMailbox.Add(new LocalTestMailboxMessage { OutboxMessageId = entry.Id, EventType = entry.EventType, Recipient = entry.Recipient, Payload = entry.Payload, StoredAt = now });
                        entry.Attempts++; entry.LastAttemptAt = now; entry.ProcessedAt = now; entry.DeliveryStatus = "LocalTestSinkStored"; entry.LastError = null;
                        await db.SaveChangesAsync(stoppingToken); await tx.CommitAsync(stoppingToken);
                    }
                    catch (Exception ex) when (ex is not OperationCanceledException)
                    {
                        await tx.RollbackAsync(stoppingToken);
                        await tx.DisposeAsync();
                        logger.LogWarning(ex, "Local test outbox item {OutboxId} could not be stored.", id);
                        db.ChangeTracker.Clear();
                        var retry = await db.OutboxMessages.FirstOrDefaultAsync(x => x.Id == id && x.ProcessedAt == null, stoppingToken);
                        if (retry is not null)
                        {
                            retry.Attempts++; retry.LastAttemptAt = DateTimeOffset.UtcNow; retry.LastError = "local_sink_failed";
                            if (retry.Attempts >= MaxAttempts) { retry.DeliveryStatus = "DeadLetter"; retry.ProcessedAt = DateTimeOffset.UtcNow; retry.NextAttemptAt = null; }
                            else retry.NextAttemptAt = DateTimeOffset.UtcNow.AddSeconds(Math.Min(300, Math.Pow(2, Math.Min(retry.Attempts, 8))));
                            await db.SaveChangesAsync(stoppingToken);
                        }
                    }
                }
            }
            catch (Exception ex) when (ex is not OperationCanceledException) { logger.LogDebug(ex, "Local test outbox poll failed; will retry."); }
            var seconds = Math.Clamp(config.GetValue<int?>("Notifications:LocalSinkPollSeconds") ?? 2, 1, 60);
            await Task.Delay(TimeSpan.FromSeconds(seconds), stoppingToken);
        }
    }

    private static bool TryGetRecipientUserId(string payload, out Guid userId)
    {
        userId = Guid.Empty;
        try { using var document = System.Text.Json.JsonDocument.Parse(payload); return document.RootElement.TryGetProperty("recipientUserId", out var value) && value.TryGetGuid(out userId); }
        catch (System.Text.Json.JsonException) { return false; }
    }
}
