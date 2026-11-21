using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Infrastructure;

namespace PersonalBranding.Api.Identity;

public sealed class MfaSessionRequirement : IAuthorizationRequirement { }
public sealed class MfaSessionHandler(AppDbContext db, UserManager<ReaderUser> users) : AuthorizationHandler<MfaSessionRequirement>
{
    protected override async Task HandleRequirementAsync(AuthorizationHandlerContext context, MfaSessionRequirement requirement)
    {
        if (context.User.Identity?.IsAuthenticated != true || !(context.User.IsInRole("Admin") || context.User.IsInRole("Moderator"))) return;
        if (!Guid.TryParse(context.User.FindFirst("sid")?.Value, out var sid) || !Guid.TryParse(users.GetUserId(context.User), out var uid)) return;
        var session = await db.UserSessions.AsNoTracking().FirstOrDefaultAsync(x => x.Id == sid && x.UserId == uid && x.MfaVerified && x.RevokedAt == null && x.ExpiresAt > DateTimeOffset.UtcNow);
        var user = await users.FindByIdAsync(uid.ToString());
        if (session is not null && user is not null && await users.GetTwoFactorEnabledAsync(user)) context.Succeed(requirement);
    }
}
