using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Features;
using PersonalBranding.Api.Infrastructure;

namespace PersonalBranding.Api.Identity;

public sealed record RegisterRequest(string Username, string Email, string Password, string DisplayName);
public sealed record VerifyEmailRequest(string UserId, string Token);
public sealed record LoginRequest(string Identifier, string Password);
public sealed record TwoFactorRequest(string Code, bool RecoveryCode = false);
public sealed record ForgotPasswordRequest(string Email);
public sealed record ResetPasswordRequest(string UserId, string Token, string NewPassword);
public sealed record ProfileUpdateRequest(string DisplayName);
public sealed record TwoFactorSetupRequest(string Code);
public sealed record SensitiveAuthRequest(string CurrentPassword);
public sealed record NotificationPreferenceRequest(bool ReplyNotificationsEnabled);

public static class AuthEndpoints
{
    public static RouteGroupBuilder MapAuthEndpoints(this IEndpointRouteBuilder routes)
    {
        var api = routes.MapGroup("/api/v1/auth").WithTags("Authentication");
        api.MapGet("/csrf", (HttpContext ctx, IAntiforgery antiforgery) =>
        {
            var tokens = antiforgery.GetAndStoreTokens(ctx);
            return Results.Ok(new { token = tokens.RequestToken });
        }).AllowAnonymous();
        api.MapPost("/register", Register).AllowAnonymous().RequireRateLimiting("auth");
        api.MapPost("/verify-email", VerifyEmail).AllowAnonymous().RequireRateLimiting("auth");
        api.MapPost("/login", Login).AllowAnonymous().RequireRateLimiting("auth");
        api.MapPost("/login/2fa", TwoFactor).AllowAnonymous().RequireRateLimiting("auth");
        api.MapPost("/logout", Logout).RequireAuthorization();
        api.MapPost("/password/forgot", Forgot).AllowAnonymous().RequireRateLimiting("auth");
        api.MapPost("/password/reset", Reset).AllowAnonymous().RequireRateLimiting("auth");
        api.MapGet("/me", Me).RequireAuthorization();
        api.MapPatch("/me", UpdateProfile).RequireAuthorization();
        api.MapPost("/2fa/setup", SetupTwoFactor).RequireAuthorization().RequireRateLimiting("auth");
        api.MapPost("/2fa/enable", EnableTwoFactor).RequireAuthorization().RequireRateLimiting("auth");
        api.MapPost("/2fa/disable", DisableTwoFactor).RequireAuthorization().RequireRateLimiting("auth");
        api.MapGet("/sessions", Sessions).RequireAuthorization();
        api.MapDelete("/sessions/{id:guid}", RevokeSession).RequireAuthorization();
        api.MapGet("/notifications/preferences", GetNotificationPreferences).RequireAuthorization();
        api.MapPut("/notifications/preferences", SetNotificationPreferences).RequireAuthorization();
        api.MapGet("/dev-mail", DevMail).AllowAnonymous();
        return api;
    }

    private static async Task<IResult> Register(RegisterRequest req, UserManager<ReaderUser> users, AppDbContext db, OutboxPayloadProtector payloadProtector)
    {
        if (string.IsNullOrWhiteSpace(req.Username) || req.Username.Length > 32 || string.IsNullOrWhiteSpace(req.DisplayName) || req.DisplayName.Length > 100 || string.IsNullOrWhiteSpace(req.Email) || req.Email.Length > 254 || string.IsNullOrWhiteSpace(req.Password))
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["request"] = ["Invalid registration details."] });
        var user = new ReaderUser { Id = Guid.NewGuid(), UserName = req.Username.Trim(), Email = req.Email.Trim(), DisplayName = req.DisplayName.Trim(), EmailConfirmed = false };
        await using var tx = await db.Database.BeginTransactionAsync();
        var created = await users.CreateAsync(user, req.Password);
        // Avoid account enumeration. Delivery state is reported separately and truthfully.
        if (created.Succeeded)
        {
            var token = await users.GenerateEmailConfirmationTokenAsync(user);
            db.OutboxMessages.Add(new OutboxMessage { EventType = "VerifyEmail", Recipient = payloadProtector.Protect(user.Email!), Payload = payloadProtector.Protect(JsonSerializer.Serialize(new { userId = user.Id, token })), CreatedAt = DateTimeOffset.UtcNow });
            await db.SaveChangesAsync(); await tx.CommitAsync();
        }
        else
        {
            await tx.RollbackAsync();
        }
        return Results.Accepted(value: new { message = "If the details are eligible, a verification message will be queued when delivery is configured.", delivery = "not-configured" });
    }

    private static async Task<IResult> VerifyEmail(VerifyEmailRequest req, UserManager<ReaderUser> users)
    {
        var user = await users.FindByIdAsync(req.UserId);
        if (user is null) return Results.BadRequest(new { error = "invalid_or_expired_token" });
        var result = await users.ConfirmEmailAsync(user, req.Token);
        return result.Succeeded ? Results.NoContent() : Results.BadRequest(new { error = "invalid_or_expired_token" });
    }

    private static async Task<IResult> Login(LoginRequest req, HttpContext ctx, UserManager<ReaderUser> users, SignInManager<ReaderUser> signIn, AppDbContext db)
    {
        if (string.IsNullOrWhiteSpace(req.Identifier) || string.IsNullOrWhiteSpace(req.Password)) return Results.Json(new { error = "invalid_credentials" }, statusCode: 401);
        var user = await users.FindByNameAsync(req.Identifier) ?? await users.FindByEmailAsync(req.Identifier);
        if (user is null || !user.EmailConfirmed) return Results.Json(new { error = "invalid_credentials" }, statusCode: 401);
        var result = await signIn.PasswordSignInAsync(user.UserName!, req.Password, isPersistent: false, lockoutOnFailure: true);
        if (result.IsLockedOut) return Results.Json(new { error = "temporarily_unavailable" }, statusCode: 423);
        if (result.RequiresTwoFactor) return Results.Json(new { requiresTwoFactor = true }, statusCode: 202);
        if (!result.Succeeded) return Results.Json(new { error = "invalid_credentials" }, statusCode: 401);
        await IssueSession(ctx, user, users, db, mfaVerified: false);
        return Results.Ok(await PublicUser(user, users));
    }

    private static async Task<IResult> TwoFactor(TwoFactorRequest req, HttpContext ctx, UserManager<ReaderUser> users, SignInManager<ReaderUser> signIn, AppDbContext db)
    {
        if (string.IsNullOrWhiteSpace(req.Code)) return Results.Json(new { error = "invalid_credentials" }, statusCode: 401);
        var pendingUser = await signIn.GetTwoFactorAuthenticationUserAsync();
        if (pendingUser is null) return Results.Json(new { error = "invalid_credentials" }, statusCode: 401);
        var result = req.RecoveryCode
            ? await signIn.TwoFactorRecoveryCodeSignInAsync(req.Code.Replace(" ", ""))
            : await signIn.TwoFactorAuthenticatorSignInAsync(req.Code, false, false);
        if (!result.Succeeded) return Results.Json(new { error = "invalid_credentials" }, statusCode: 401);
        await IssueSession(ctx, pendingUser, users, db, mfaVerified: true);
        return Results.Ok(await PublicUser(pendingUser, users));
    }

    private static async Task IssueSession(HttpContext ctx, ReaderUser user, UserManager<ReaderUser> users, AppDbContext db, bool mfaVerified)
    {
        await ctx.SignOutAsync(IdentityConstants.ApplicationScheme);
        var sid = Guid.NewGuid();
        db.UserSessions.Add(new UserSession { Id = sid, UserId = user.Id, MfaVerified = mfaVerified, CreatedAt = DateTimeOffset.UtcNow, ExpiresAt = DateTimeOffset.UtcNow.AddHours(12) });
        db.AuditRecords.Add(new AuditRecord { ActorId = user.Id, Action = "auth.login", EntityType = "session", EntityId = sid.ToString(), CreatedAt = DateTimeOffset.UtcNow });
        await db.SaveChangesAsync();
        var roles = await users.GetRolesAsync(user);
        var claims = new List<Claim> { new(ClaimTypes.NameIdentifier, user.Id.ToString()), new(ClaimTypes.Name, user.UserName ?? ""), new("sid", sid.ToString()) };
        claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));
        if (mfaVerified) claims.Add(new Claim("amr", "mfa"));
        await ctx.SignInAsync(IdentityConstants.ApplicationScheme, new ClaimsPrincipal(new ClaimsIdentity(claims, IdentityConstants.ApplicationScheme)));
    }

    private static async Task<object> PublicUser(ReaderUser user, UserManager<ReaderUser> users) => new { user.Id, user.UserName, user.DisplayName, emailVerified = user.EmailConfirmed, roles = await users.GetRolesAsync(user) };
    private static async Task<IResult> Me(ClaimsPrincipal principal, UserManager<ReaderUser> users)
    {
        var user = await users.GetUserAsync(principal);
        return user is null ? Results.Unauthorized() : Results.Ok(await PublicUser(user, users));
    }
    private static async Task<IResult> UpdateProfile(ProfileUpdateRequest req, ClaimsPrincipal principal, UserManager<ReaderUser> users, AppDbContext db)
    {
        if (req.DisplayName.Trim().Length is < 1 or > 100) return Results.ValidationProblem(new Dictionary<string, string[]> { ["displayName"] = ["Must be between 1 and 100 characters."] });
        var user = await users.GetUserAsync(principal); if (user is null) return Results.Unauthorized();
        user.DisplayName = req.DisplayName.Trim(); var result = await users.UpdateAsync(user);
        if (result.Succeeded) { db.AuditRecords.Add(Audit(user.Id, "profile.update", "user", user.Id.ToString())); await db.SaveChangesAsync(); }
        return result.Succeeded ? Results.Ok(await PublicUser(user, users)) : Results.ValidationProblem(result.Errors.ToDictionary(x => x.Code, x => new[] { x.Description }));
    }
    private static async Task<IResult> Logout(HttpContext ctx, ClaimsPrincipal principal, AppDbContext db)
    {
        if (Guid.TryParse(principal.FindFirst("sid")?.Value, out var sid)) { var s = await db.UserSessions.FindAsync(sid); if (s is not null) s.RevokedAt = DateTimeOffset.UtcNow; await db.SaveChangesAsync(); }
        await ctx.SignOutAsync(IdentityConstants.ApplicationScheme); return Results.NoContent();
    }
    private static async Task<IResult> Forgot(ForgotPasswordRequest req, UserManager<ReaderUser> users, AppDbContext db, OutboxPayloadProtector payloadProtector)
    {
        var user = await users.FindByEmailAsync(req.Email);
        if (user is not null && user.EmailConfirmed)
        {
            var token = await users.GeneratePasswordResetTokenAsync(user);
            db.OutboxMessages.Add(new OutboxMessage { EventType = "PasswordReset", Recipient = payloadProtector.Protect(user.Email!), Payload = payloadProtector.Protect(JsonSerializer.Serialize(new { userId = user.Id, token })), CreatedAt = DateTimeOffset.UtcNow });
            await db.SaveChangesAsync();
        }
        return Results.Accepted(value: new { message = "If the account is eligible, recovery instructions will be queued when delivery is configured.", delivery = "not-configured" });
    }
    private static async Task<IResult> Reset(ResetPasswordRequest req, UserManager<ReaderUser> users, AppDbContext db)
    {
        if (string.IsNullOrWhiteSpace(req.UserId) || string.IsNullOrWhiteSpace(req.Token) || string.IsNullOrWhiteSpace(req.NewPassword)) return Results.BadRequest(new { error = "invalid_or_expired_token" });
        var user = await users.FindByIdAsync(req.UserId); if (user is null) return Results.BadRequest(new { error = "invalid_or_expired_token" });
        await using var tx = await db.Database.BeginTransactionAsync();
        var result = await users.ResetPasswordAsync(user, req.Token, req.NewPassword);
        if (result.Succeeded) { await users.UpdateSecurityStampAsync(user); var sessions = await db.UserSessions.Where(x => x.UserId == user.Id && x.RevokedAt == null).ToListAsync(); foreach (var session in sessions) session.RevokedAt = DateTimeOffset.UtcNow; db.AuditRecords.Add(Audit(user.Id, "auth.password_reset", "user", user.Id.ToString())); await db.SaveChangesAsync(); await tx.CommitAsync(); }
        else await tx.RollbackAsync();
        return result.Succeeded ? Results.NoContent() : Results.BadRequest(new { error = "invalid_or_expired_token" });
    }
    private static async Task<IResult> SetupTwoFactor(SensitiveAuthRequest req, ClaimsPrincipal p, UserManager<ReaderUser> users, SensitiveAuthLimiter limiter, HttpContext ctx, CancellationToken ct)
    {
        var user = await users.GetUserAsync(p); if (user is null) return Results.Unauthorized();
        if (await users.GetTwoFactorEnabledAsync(user)) return Results.Conflict(new { error = "mfa_already_enabled" });
        if (!await limiter.TryAcquireAsync(ctx, ct)) return Results.StatusCode(StatusCodes.Status429TooManyRequests);
        if (string.IsNullOrWhiteSpace(req.CurrentPassword) || !await users.CheckPasswordAsync(user, req.CurrentPassword))
        {
            await users.AccessFailedAsync(user);
            return await users.IsLockedOutAsync(user) ? Results.Json(new { error = "temporarily_unavailable" }, statusCode: 423) : Results.Json(new { error = "invalid_credentials" }, statusCode: 401);
        }
        await users.ResetAccessFailedCountAsync(user);
        var key = await users.GetAuthenticatorKeyAsync(user); if (string.IsNullOrEmpty(key)) { await users.ResetAuthenticatorKeyAsync(user); key = await users.GetAuthenticatorKeyAsync(user); }
        ctx.Response.Headers.CacheControl = "no-store";
        return Results.Ok(new { sharedKey = key, uri = $"otpauth://totp/PersonalBranding:{Uri.EscapeDataString(user.Email ?? user.UserName ?? "reader")}?secret={key}&issuer=PersonalBranding" });
    }
    private static async Task<IResult> EnableTwoFactor(TwoFactorSetupRequest req, ClaimsPrincipal p, UserManager<ReaderUser> users, AppDbContext db, SensitiveAuthLimiter limiter, HttpContext ctx, CancellationToken ct)
    {
        var user = await users.GetUserAsync(p); if (user is null) return Results.Unauthorized();
        if (await users.GetTwoFactorEnabledAsync(user)) return Results.Conflict(new { error = "mfa_already_enabled" });
        if (!await limiter.TryAcquireAsync(ctx, ct)) return Results.StatusCode(StatusCodes.Status429TooManyRequests);
        if (string.IsNullOrWhiteSpace(req.Code)) return Results.BadRequest(new { error = "invalid_code" });
        var valid = await users.VerifyTwoFactorTokenAsync(user, users.Options.Tokens.AuthenticatorTokenProvider, req.Code);
        if (!valid) { await users.AccessFailedAsync(user); return await users.IsLockedOutAsync(user) ? Results.Json(new { error = "temporarily_unavailable" }, statusCode: 423) : Results.BadRequest(new { error = "invalid_code" }); }
        await users.ResetAccessFailedCountAsync(user);
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        await users.SetTwoFactorEnabledAsync(user, true); var recovery = await users.GenerateNewTwoFactorRecoveryCodesAsync(user, 8);
        var sessions = await db.UserSessions.Where(x => x.UserId == user.Id && x.RevokedAt == null).ToListAsync(ct); foreach (var session in sessions) session.RevokedAt = DateTimeOffset.UtcNow;
        db.AuditRecords.Add(Audit(user.Id, "auth.mfa_enable", "user", user.Id.ToString())); await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); await ctx.SignOutAsync(IdentityConstants.ApplicationScheme);
        ctx.Response.Headers.CacheControl = "no-store";
        return Results.Ok(new { recoveryCodes = recovery, reloginRequired = true });
    }
    private static async Task<IResult> DisableTwoFactor(TwoFactorSetupRequest req, ClaimsPrincipal p, UserManager<ReaderUser> users, AppDbContext db, SensitiveAuthLimiter limiter, HttpContext ctx, CancellationToken ct)
    {
        var user = await users.GetUserAsync(p); if (user is null) return Results.Unauthorized();
        var roles = await users.GetRolesAsync(user);
        if (roles.Contains("Admin") || roles.Contains("Moderator")) return Results.Problem("Privileged accounts cannot disable MFA while assigned a privileged role.", statusCode: 403, title: "MFA is required");
        if (!await limiter.TryAcquireAsync(ctx, ct)) return Results.StatusCode(StatusCodes.Status429TooManyRequests);
        if (string.IsNullOrWhiteSpace(req.Code)) return Results.BadRequest(new { error = "invalid_code" });
        if (!await users.VerifyTwoFactorTokenAsync(user, users.Options.Tokens.AuthenticatorTokenProvider, req.Code)) { await users.AccessFailedAsync(user); return await users.IsLockedOutAsync(user) ? Results.Json(new { error = "temporarily_unavailable" }, statusCode: 423) : Results.BadRequest(new { error = "invalid_code" }); }
        await users.ResetAccessFailedCountAsync(user);
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        await users.SetTwoFactorEnabledAsync(user, false); var sessions = await db.UserSessions.Where(x => x.UserId == user.Id && x.RevokedAt == null).ToListAsync(ct); foreach (var session in sessions) session.RevokedAt = DateTimeOffset.UtcNow; db.AuditRecords.Add(Audit(user.Id, "auth.mfa_disable", "user", user.Id.ToString())); await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); await ctx.SignOutAsync(IdentityConstants.ApplicationScheme); return Results.NoContent();
    }
    private static async Task<IResult> Sessions(ClaimsPrincipal p, AppDbContext db)
    {
        if (!Guid.TryParse(p.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var uid)) return Results.Unauthorized();
        return Results.Ok(await db.UserSessions.AsNoTracking().Where(x => x.UserId == uid && x.RevokedAt == null && x.ExpiresAt > DateTimeOffset.UtcNow).Select(x => new { x.Id, x.CreatedAt, x.ExpiresAt, current = x.Id.ToString() == p.FindFirst("sid")!.Value }).ToListAsync());
    }
    private static async Task<IResult> GetNotificationPreferences(ClaimsPrincipal p, AppDbContext db)
    {
        if (!Guid.TryParse(p.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var uid)) return Results.Unauthorized();
        var row = await db.NotificationPreferences.AsNoTracking().FirstOrDefaultAsync(x => x.UserId == uid);
        return Results.Ok(new { replyNotificationsEnabled = row?.ReplyNotificationsEnabled ?? true });
    }
    private static async Task<IResult> SetNotificationPreferences(NotificationPreferenceRequest req, ClaimsPrincipal p, AppDbContext db)
    {
        if (!Guid.TryParse(p.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var uid)) return Results.Unauthorized();
        var row = await db.NotificationPreferences.FirstOrDefaultAsync(x => x.UserId == uid);
        if (row is null) { row = new NotificationPreference { UserId = uid }; db.NotificationPreferences.Add(row); }
        row.ReplyNotificationsEnabled = req.ReplyNotificationsEnabled; row.UpdatedAt = DateTimeOffset.UtcNow;
        db.AuditRecords.Add(Audit(uid, "notification.preferences.update", "user", uid.ToString())); await db.SaveChangesAsync();
        return Results.Ok(new { replyNotificationsEnabled = row.ReplyNotificationsEnabled });
    }
    private static async Task<IResult> RevokeSession(Guid id, ClaimsPrincipal p, AppDbContext db, HttpContext ctx)
    {
        if (!Guid.TryParse(p.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var uid)) return Results.Unauthorized();
        var s = await db.UserSessions.FirstOrDefaultAsync(x => x.Id == id && x.UserId == uid && x.RevokedAt == null); if (s is null) return Results.NotFound();
        s.RevokedAt = DateTimeOffset.UtcNow; db.AuditRecords.Add(Audit(uid, "auth.session_revoke", "session", id.ToString())); await db.SaveChangesAsync();
        if (p.FindFirst("sid")?.Value == id.ToString()) await ctx.SignOutAsync(IdentityConstants.ApplicationScheme);
        return Results.NoContent();
    }
    private static async Task<IResult> DevMail(AppDbContext db, IWebHostEnvironment env, HttpContext ctx, IConfiguration config, OutboxPayloadProtector payloadProtector)
    {
        if (!(env.IsDevelopment() || env.IsEnvironment("Testing")) || !config.GetValue<bool>("Development:EnableMailInspection") || ctx.Connection.RemoteIpAddress is not { } ip || !System.Net.IPAddress.IsLoopback(ip)) return Results.NotFound();
        var queuedRows = await db.OutboxMessages.AsNoTracking().OrderByDescending(x => x.CreatedAt).Take(100).ToListAsync();
        var queued = queuedRows.Select(x => new { x.Id, x.EventType, Recipient = payloadProtector.RevealForLocalInspection(x.Recipient), Payload = payloadProtector.RevealForLocalInspection(x.Payload), x.CreatedAt, x.DeliveryStatus, x.Attempts }).ToList();
        var mailboxRows = await db.LocalTestMailbox.AsNoTracking().OrderByDescending(x => x.StoredAt).Take(100).ToListAsync();
        var mailbox = mailboxRows.Select(x => new { x.OutboxMessageId, x.EventType, Recipient = payloadProtector.RevealForLocalInspection(x.Recipient), Payload = payloadProtector.RevealForLocalInspection(x.Payload), x.StoredAt }).ToList();
        return Results.Ok(new { mode = "local-inspection-only-no-external-delivery", queued, mailbox });
    }
    private static AuditRecord Audit(Guid actor, string action, string type, string id) => new() { ActorId = actor, Action = action, EntityType = type, EntityId = id, CreatedAt = DateTimeOffset.UtcNow };
}
