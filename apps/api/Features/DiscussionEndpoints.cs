using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Content;
using PersonalBranding.Api.Identity;
using PersonalBranding.Api.Infrastructure;
using Npgsql;

namespace PersonalBranding.Api.Features;

public sealed record CommentRequest(string Body, Guid? ParentId, string CaptchaToken);
public sealed record ModerationRequest(string Status, string? Reason);
public sealed record BulkModerationRequest(IReadOnlyList<Guid> CommentIds, string Status, string? Reason);
public static class DiscussionEndpoints
{
    private static readonly string[] Locales = ["fa", "en", "tr"];
    public static void MapDiscussionEndpoints(this IEndpointRouteBuilder routes)
    {
        var api = routes.MapGroup("/api/v1").WithTags("Discussion");
        api.MapGet("/public/content/{id:guid}/{locale}/comments", PublicComments).AllowAnonymous();
        api.MapPost("/content/{id:guid}/{locale}/comments", Submit).RequireAuthorization();
        api.MapGet("/admin/comments", AdminComments).RequireAuthorization("ModeratorMfa");
        api.MapPost("/admin/comments/{commentId:guid}/moderate", Moderate).RequireAuthorization("ModeratorMfa");
        api.MapPost("/admin/comments/moderate-bulk", ModerateBulk).RequireAuthorization("ModeratorMfa");
    }
    private static async Task<IResult> PublicComments(Guid id, string locale, int? page, AppDbContext db, HttpContext ctx, CancellationToken ct)
    {
        if (!Locales.Contains(locale)) return Results.NotFound();
        var targetPublished = await db.ContentVariants.AsNoTracking().AnyAsync(x => x.ContentItemId == id && x.Locale == locale && x.Status == PublicationStatus.Published && (x.ContentItem.Kind == ContentKind.Article || x.ContentItem.Kind == ContentKind.Project), ct);
        if (!targetPublished) return Results.NotFound();
        ctx.Response.Headers.CacheControl = "no-store";
        var p = Math.Clamp(page ?? 1, 1, 10000); var size = 25;
        var query = db.Comments.AsNoTracking().Where(x => x.ContentItemId == id && x.Locale == locale && x.Status == "Approved");
        var rootIds = await query.Where(x => x.ParentId == null).OrderBy(x => x.CreatedAt).ThenBy(x => x.Id)
            .Skip((p - 1) * size).Take(size + 1).Select(x => x.Id).ToListAsync(ct);
        var hasMore = rootIds.Count > size;
        if (hasMore) rootIds.RemoveAt(size);
        var rows = await query.Where(x => rootIds.Contains(x.Id) || (x.ParentId != null && rootIds.Contains(x.ParentId.Value)))
            .OrderBy(x => x.CreatedAt).ThenBy(x => x.Id)
            .Join(db.Users.AsNoTracking(), c => c.AuthorId, u => u.Id, (c,u) => new { c.Id, c.ParentId, c.Body, c.CreatedAt, author = u.DisplayName }).ToListAsync(ct);
        return Results.Ok(new { page = p, pageSize = size, hasMore, items = rows });
    }
    private static async Task<IResult> Submit(Guid id, string locale, CommentRequest req, ClaimsPrincipal p, AppDbContext db, UserManager<ReaderUser> users, ICaptchaVerifier captcha, DiscussionAbuseLimiter abuse, HttpContext ctx, CancellationToken ct)
    {
        var user = await users.GetUserAsync(p);
        if (user is null || !user.EmailConfirmed) return Results.Forbid();
        if (!await abuse.TryAcquireAsync(ctx, ct)) return Results.StatusCode(StatusCodes.Status429TooManyRequests);
        if (!Locales.Contains(locale) || string.IsNullOrWhiteSpace(req.Body) || req.Body.Length > 4000) return Results.ValidationProblem(new Dictionary<string, string[]> { ["body"] = ["Comment must contain 1 to 4000 characters."] });
        var target = await db.ContentVariants.AsNoTracking().AnyAsync(x => x.ContentItemId == id && x.Locale == locale && x.Status == PublicationStatus.Published && (x.ContentItem.Kind == ContentKind.Article || x.ContentItem.Kind == ContentKind.Project), ct);
        if (!target) return Results.NotFound();
        if (req.ParentId is Guid parentId)
        {
            var parent = await db.Comments.AsNoTracking().FirstOrDefaultAsync(x => x.Id == parentId && x.ContentItemId == id && x.Locale == locale && x.Status == "Approved", ct);
            if (parent is null) return Results.BadRequest(new { error = "invalid_parent" });
            var depth = 1; var cursor = parent;
            while (cursor.ParentId is Guid up && depth <= 2) { var next = await db.Comments.AsNoTracking().FirstOrDefaultAsync(x => x.Id == up, ct); if (next is null) break; cursor = next; depth++; }
            if (depth >= 2) return Results.BadRequest(new { error = "maximum_reply_depth" });
        }
        var body = System.Text.RegularExpressions.Regex.Replace(req.Body, "<[^>]*>", " ").Trim();
        if (string.IsNullOrWhiteSpace(body) || body.Length > 4000 || body.Any(c => char.IsControl(c) && c is not '\n' and not '\r' and not '\t') || System.Text.RegularExpressions.Regex.Matches(body, @"https?://", System.Text.RegularExpressions.RegexOptions.IgnoreCase).Count > 3)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["body"] = ["Comment contains unsupported or excessive content."] });
        var duplicate = await db.Comments.AnyAsync(x => x.AuthorId == user.Id && x.Body == body && x.CreatedAt > DateTimeOffset.UtcNow.AddMinutes(-3), ct);
        if (duplicate) return Results.StatusCode(StatusCodes.Status429TooManyRequests);
        // CAPTCHA verification is deliberately after target and shape checks and always server-side.
        if (!await captcha.VerifyAsync(req.CaptchaToken, ctx.Connection.RemoteIpAddress?.ToString(), ct)) return Results.BadRequest(new { error = "captcha_failed" });
        var tokenHash = CaptchaTokenHash.Hash(req.CaptchaToken);
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        if (await db.CaptchaUses.AnyAsync(x => x.TokenHash == tokenHash, ct)) return Results.BadRequest(new { error = "captcha_replayed" });
        var comment = new Comment { ContentItemId = id, Locale = locale, AuthorId = user.Id, ParentId = req.ParentId, Body = body, Status = "Pending", CreatedAt = DateTimeOffset.UtcNow };
        db.CaptchaUses.Add(new CaptchaUse { TokenHash = tokenHash, UsedAt = DateTimeOffset.UtcNow }); db.Comments.Add(comment);
        db.AuditRecords.Add(new AuditRecord { ActorId = user.Id, Action = "comment.submit", EntityType = "comment", EntityId = comment.Id.ToString(), CreatedAt = comment.CreatedAt });
        try { await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex)) { await tx.RollbackAsync(ct); return Results.BadRequest(new { error = "captcha_replayed" }); }
        return Results.Accepted($"/api/v1/content/{id}/{locale}/comments/{comment.Id}", new { comment.Id, status = "Pending" });
    }
    private static async Task<IResult> AdminComments(string? status, int? page, AppDbContext db, CancellationToken ct)
    {
        var selected = string.IsNullOrWhiteSpace(status) ? "Pending" : status;
        if (selected is not ("Pending" or "Approved" or "Rejected")) return Results.BadRequest(new { error = "invalid_status" });
        var p = Math.Clamp(page ?? 1, 1, 10000);
        var rows = await db.Comments.AsNoTracking().Where(x => x.Status == selected).OrderBy(x => x.CreatedAt).Skip((p - 1) * 50).Take(50).Join(db.Users.AsNoTracking(), c => c.AuthorId, u => u.Id, (c,u) => new { c.Id, c.ContentItemId, c.Locale, c.ParentId, c.Body, c.Status, c.ModerationReason, c.CreatedAt, author = new { u.Id, u.UserName, u.DisplayName } }).ToListAsync(ct);
        return Results.Ok(new { page = p, items = rows });
    }
    private static async Task<IResult> Moderate(Guid commentId, ModerationRequest req, ClaimsPrincipal p, AppDbContext db, OutboxPayloadProtector payloadProtector, CancellationToken ct)
    {
        if (req.Status is not ("Approved" or "Rejected") || req.Reason?.Length > 500) return Results.BadRequest(new { error = "invalid_moderation" });
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var comment = await db.Comments.FirstOrDefaultAsync(x => x.Id == commentId, ct); if (comment is null) return Results.NotFound();
        var wasApproved = comment.Status == "Approved";
        comment.Status = req.Status; comment.ModerationReason = string.IsNullOrWhiteSpace(req.Reason) ? null : req.Reason.Trim();
        comment.Version = Guid.NewGuid();
        db.AuditRecords.Add(new AuditRecord { ActorId = Guid.TryParse(p.FindFirstValue(ClaimTypes.NameIdentifier), out var actor) ? actor : null, Action = "comment." + req.Status.ToLowerInvariant(), EntityType = "comment", EntityId = commentId.ToString(), CreatedAt = DateTimeOffset.UtcNow });
        if (req.Status == "Approved" && !wasApproved) await QueueReplyNotification(comment, db, payloadProtector, ct);
        try { await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); return Results.Ok(new { comment.Id, status = comment.Status }); }
        catch (DbUpdateConcurrencyException) { await tx.RollbackAsync(ct); return Results.Conflict(new { error = "moderation_conflict" }); }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex)) { await tx.RollbackAsync(ct); return Results.Conflict(new { error = "moderation_conflict" }); }
    }

    private static async Task<IResult> ModerateBulk(BulkModerationRequest req, ClaimsPrincipal p, AppDbContext db, OutboxPayloadProtector payloadProtector, CancellationToken ct)
    {
        var ids = req.CommentIds?.Distinct().ToArray() ?? [];
        if (ids.Length is < 1 or > 25 || req.Status is not ("Approved" or "Rejected") || req.Reason?.Length > 500) return Results.BadRequest(new { error = "invalid_bulk_moderation" });
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var rows = await db.Comments.Where(x => ids.Contains(x.Id)).ToListAsync(ct);
        if (rows.Count != ids.Length) return Results.NotFound();
        var actorId = Guid.TryParse(p.FindFirstValue(ClaimTypes.NameIdentifier), out var parsedActor) ? parsedActor : (Guid?)null;
        foreach (var comment in rows)
        {
            var wasApproved = comment.Status == "Approved"; comment.Status = req.Status; comment.ModerationReason = string.IsNullOrWhiteSpace(req.Reason) ? null : req.Reason.Trim(); comment.Version = Guid.NewGuid();
            db.AuditRecords.Add(new AuditRecord { ActorId = actorId, Action = "comment." + req.Status.ToLowerInvariant(), EntityType = "comment", EntityId = comment.Id.ToString(), CreatedAt = DateTimeOffset.UtcNow });
            if (req.Status == "Approved" && !wasApproved) await QueueReplyNotification(comment, db, payloadProtector, ct);
        }
        try { await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); return Results.Ok(new { updated = rows.Select(x => new { x.Id, x.Status }) }); }
        catch (DbUpdateConcurrencyException) { await tx.RollbackAsync(ct); return Results.Conflict(new { error = "moderation_conflict" }); }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex)) { await tx.RollbackAsync(ct); return Results.Conflict(new { error = "moderation_conflict" }); }
    }

    private static async Task QueueReplyNotification(Comment comment, AppDbContext db, OutboxPayloadProtector payloadProtector, CancellationToken ct)
    {
        if (comment.ParentId is not Guid parentId) return;
        var parent = await db.Comments.FirstOrDefaultAsync(x => x.Id == parentId, ct); if (parent is null || parent.AuthorId == comment.AuthorId) return;
        var preference = await db.NotificationPreferences.AsNoTracking().FirstOrDefaultAsync(x => x.UserId == parent.AuthorId, ct);
        if (preference is { ReplyNotificationsEnabled: false }) return;
        var key = $"comment-reply:{comment.Id}";
        if (await db.OutboxMessages.AnyAsync(x => x.IdempotencyKey == key, ct)) return;
        var recipient = await db.Users.AsNoTracking().Where(x => x.Id == parent.AuthorId && x.EmailConfirmed).Select(x => x.Email).FirstOrDefaultAsync(ct);
        if (!string.IsNullOrWhiteSpace(recipient)) db.OutboxMessages.Add(new OutboxMessage { EventType = "CommentReply", Recipient = payloadProtector.Protect(recipient), Payload = System.Text.Json.JsonSerializer.Serialize(new { commentId = comment.Id, parentId, recipientUserId = parent.AuthorId }), IdempotencyKey = key, CreatedAt = DateTimeOffset.UtcNow });
    }
    private static bool IsUniqueViolation(DbUpdateException ex) => ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };
}
