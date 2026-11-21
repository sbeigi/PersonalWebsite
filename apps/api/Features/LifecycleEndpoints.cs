using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Infrastructure;
using Npgsql;

namespace PersonalBranding.Api.Features;

public sealed record NewsletterSubscribeRequest(string Email, bool Consent, string CaptchaToken);
public sealed record NewsletterTokenRequest(string Token);
public sealed record ContactRequest(string Name, string Email, string Message, string CaptchaToken);
public static class LifecycleEndpoints
{
    public static void MapLifecycleEndpoints(this IEndpointRouteBuilder routes)
    {
        var api = routes.MapGroup("/api/v1").WithTags("Newsletter and Contact");
        api.MapPost("/newsletter/subscribe", Subscribe).AllowAnonymous().RequireRateLimiting("write");
        api.MapPost("/newsletter/confirm", Confirm).AllowAnonymous().RequireRateLimiting("auth");
        api.MapPost("/newsletter/unsubscribe", Unsubscribe).AllowAnonymous().RequireRateLimiting("auth");
        api.MapGet("/admin/newsletter", NewsletterList).RequireAuthorization("AdminMfa");
        api.MapPost("/contact", Contact).AllowAnonymous().RequireRateLimiting("write");
        api.MapGet("/admin/contact", ContactInbox).RequireAuthorization("AdminMfa");
        api.MapGet("/admin/contact/retention-preview", ContactRetentionPreview).RequireAuthorization("AdminMfa");
        api.MapDelete("/admin/contact/{id:guid}", DeleteContact).RequireAuthorization("AdminMfa");
    }

    private static async Task<IResult> Subscribe(NewsletterSubscribeRequest req, AppDbContext db, ICaptchaVerifier captcha, OutboxPayloadProtector payloadProtector, HttpContext ctx, CancellationToken ct)
    {
        if (!req.Consent) return Results.BadRequest(new { error = "explicit_consent_required" });
        if (!EmailValid(req.Email) || !await captcha.VerifyAsync(req.CaptchaToken, ctx.Connection.RemoteIpAddress?.ToString(), ct)) return Results.Accepted(value: new { message = "If eligible, a confirmation message will be queued when delivery is configured.", delivery = "not-configured" });
        var email = req.Email.Trim().ToLowerInvariant(); var hash = Hash(email); var captchaHash = CaptchaTokenHash.Hash(req.CaptchaToken);
        var row = await db.NewsletterSubscribers.FirstOrDefaultAsync(x => x.EmailHash == hash, ct);
        var confirmToken = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32)); var unsubscribeToken = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32)); var now = DateTimeOffset.UtcNow;
        if (row is null) { row = new NewsletterSubscriber { Email = email, EmailHash = hash, CreatedAt = now }; db.NewsletterSubscribers.Add(row); }
        row.Confirmed = false; row.Unsubscribed = false; row.TokenHash = Hash(confirmToken); row.UnsubscribeTokenHash = Hash(unsubscribeToken); row.ConsentAt = now;
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        if (await db.CaptchaUses.AnyAsync(x => x.TokenHash == captchaHash, ct)) return Results.BadRequest(new { error = "captcha_replayed" });
        db.CaptchaUses.Add(new CaptchaUse { TokenHash = captchaHash, UsedAt = now });
        db.OutboxMessages.Add(new OutboxMessage { EventType = "NewsletterDoubleOptIn", Recipient = payloadProtector.Protect(email), Payload = payloadProtector.Protect(System.Text.Json.JsonSerializer.Serialize(new { confirmToken, unsubscribeToken })), CreatedAt = now });
        try { await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            await tx.RollbackAsync(ct);
            if (IsCaptchaUniqueViolation(ex)) return Results.BadRequest(new { error = "captcha_replayed" });
            return Results.Accepted(value: new { message = "If eligible, a confirmation message will be queued when delivery is configured.", delivery = "not-configured" });
        }
        return Results.Accepted(value: new { message = "If eligible, a confirmation message will be queued when delivery is configured.", delivery = "not-configured" });
    }
    private static async Task<IResult> Confirm(NewsletterTokenRequest req, AppDbContext db, CancellationToken ct)
    {
        var row = await db.NewsletterSubscribers.FirstOrDefaultAsync(x => x.TokenHash == Hash(req.Token), ct);
        if (row is null || row.Unsubscribed) return Results.BadRequest(new { error = "invalid_or_expired_token" });
        row.Confirmed = true; row.TokenHash = null; await db.SaveChangesAsync(ct); return Results.NoContent();
    }
    private static async Task<IResult> Unsubscribe(NewsletterTokenRequest req, AppDbContext db, CancellationToken ct)
    {
        var row = await db.NewsletterSubscribers.FirstOrDefaultAsync(x => x.UnsubscribeTokenHash == Hash(req.Token), ct);
        if (row is null) return Results.BadRequest(new { error = "invalid_or_expired_token" });
        row.Unsubscribed = true; row.Confirmed = false; row.TokenHash = null; row.UnsubscribeTokenHash = null; await db.SaveChangesAsync(ct); return Results.NoContent();
    }
    private static async Task<IResult> NewsletterList(AppDbContext db, HttpContext ctx, CancellationToken ct)
    {
        ctx.Response.Headers.CacheControl = "no-store";
        return Results.Ok(await db.NewsletterSubscribers.AsNoTracking().OrderByDescending(x => x.ConsentAt).Take(500).Select(x => new { x.Id, x.Email, x.Confirmed, x.Unsubscribed, x.ConsentAt, x.CreatedAt }).ToListAsync(ct));
    }
    private static async Task<IResult> Contact(ContactRequest req, AppDbContext db, ICaptchaVerifier captcha, OutboxPayloadProtector payloadProtector, HttpContext ctx, IConfiguration config, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Name) || req.Name.Length > 100 || !EmailValid(req.Email) || string.IsNullOrWhiteSpace(req.Message) || req.Message.Length > 8000) return Results.ValidationProblem(new Dictionary<string, string[]> { ["request"] = ["Invalid contact form fields."] });
        if (!await captcha.VerifyAsync(req.CaptchaToken, ctx.Connection.RemoteIpAddress?.ToString(), ct)) return Results.BadRequest(new { error = "captcha_failed" });
        var hash = CaptchaTokenHash.Hash(req.CaptchaToken); var now = DateTimeOffset.UtcNow;
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        if (await db.CaptchaUses.AnyAsync(x => x.TokenHash == hash, ct)) return Results.BadRequest(new { error = "captcha_replayed" });
        var message = new ContactMessage { Name = req.Name.Trim(), Email = req.Email.Trim(), Message = req.Message.Trim(), CreatedAt = now };
        db.CaptchaUses.Add(new CaptchaUse { TokenHash = hash, UsedAt = now }); db.ContactMessages.Add(message);
        var inbox = config["Contact:AdminInbox"];
        if (!string.IsNullOrWhiteSpace(inbox)) db.OutboxMessages.Add(new OutboxMessage { EventType = "ContactReceived", Recipient = payloadProtector.Protect(inbox), Payload = System.Text.Json.JsonSerializer.Serialize(new { message.Id }), CreatedAt = now });
        try { await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); }
        catch (DbUpdateException ex) when (IsCaptchaUniqueViolation(ex)) { await tx.RollbackAsync(ct); return Results.BadRequest(new { error = "captcha_replayed" }); }
        return Results.Accepted(value: new { message = "Your message was stored for review.", delivery = string.IsNullOrWhiteSpace(inbox) ? "inbox-only" : "notification-not-configured" });
    }
    private static async Task<IResult> ContactInbox(AppDbContext db, HttpContext ctx, CancellationToken ct)
    {
        ctx.Response.Headers.CacheControl = "no-store";
        return Results.Ok(await db.ContactMessages.AsNoTracking().Where(x => x.DeletedAt == null).OrderByDescending(x => x.CreatedAt).Take(100).Select(x => new { x.Id, x.Name, x.Email, x.Message, x.CreatedAt }).ToListAsync(ct));
    }
    private static async Task<IResult> DeleteContact(Guid id, AppDbContext db, CancellationToken ct)
    {
        var row = await db.ContactMessages.FirstOrDefaultAsync(x => x.Id == id && x.DeletedAt == null, ct); if (row is null) return Results.NotFound();
        row.DeletedAt = DateTimeOffset.UtcNow; await db.SaveChangesAsync(ct); return Results.NoContent();
    }
    private static async Task<IResult> ContactRetentionPreview(AppDbContext db, HttpContext ctx, IConfiguration config, CancellationToken ct)
    {
        ctx.Response.Headers.CacheControl = "no-store";
        var days = config.GetValue("Contact:RetentionDays", 180);
        if (days is < 30 or > 3650) return Results.Problem("Contact retention configuration must be between 30 and 3650 days.", statusCode: StatusCodes.Status503ServiceUnavailable);
        var cutoff = DateTimeOffset.UtcNow.AddDays(-days);
        var count = await db.ContactMessages.CountAsync(x => x.DeletedAt != null && x.DeletedAt < cutoff, ct);
        return Results.Ok(new { enabled = config.GetValue<bool>("Contact:EnableRetentionCleanup"), retentionDays = days, eligibleSoftDeletedCount = count, cutoffUtc = cutoff });
    }
    private static bool EmailValid(string email) => !string.IsNullOrWhiteSpace(email) && email.Length <= 254 && System.Text.RegularExpressions.Regex.IsMatch(email, @"^[^\s@]+@[^\s@]+\.[^\s@]+$");
    private static string Hash(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value.Trim().ToLowerInvariant())));
    private static bool IsUniqueViolation(DbUpdateException ex) => ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };
    private static bool IsCaptchaUniqueViolation(DbUpdateException ex) => ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "IX_CaptchaUses_TokenHash" };
}
