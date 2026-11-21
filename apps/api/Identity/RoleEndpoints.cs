using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Features;
using PersonalBranding.Api.Infrastructure;

namespace PersonalBranding.Api.Identity;

public static class RoleEndpoints
{
    public static void MapRoleEndpoints(this IEndpointRouteBuilder routes)
    {
        routes.MapPost("/api/v1/admin/users/{userId:guid}/moderator", AddModerator).RequireAuthorization("AdminMfa");
        routes.MapDelete("/api/v1/admin/users/{userId:guid}/moderator", RemoveModerator).RequireAuthorization("AdminMfa");
    }
    private static async Task<IResult> AddModerator(Guid userId, ClaimsPrincipal actor, UserManager<ReaderUser> users, RoleManager<ReaderRole> roles, AppDbContext db)
    {
        var target = await users.FindByIdAsync(userId.ToString()); if (target is null) return Results.NotFound();
        if (!target.EmailConfirmed || !await users.GetTwoFactorEnabledAsync(target)) return Results.Conflict(new { error = "verified_account_with_mfa_required" });
        if (!await roles.RoleExistsAsync("Moderator")) await roles.CreateAsync(new ReaderRole { Name = "Moderator" });
        var result = await users.AddToRoleAsync(target, "Moderator");
        if (!result.Succeeded) return Results.Conflict(new { error = "role_assignment_failed" });
        await RevokeSessions(target.Id, db);
        db.AuditRecords.Add(new AuditRecord { ActorId = Guid.Parse(actor.FindFirstValue(ClaimTypes.NameIdentifier)!), Action = "role.moderator.assign", EntityType = "user", EntityId = target.Id.ToString(), CreatedAt = DateTimeOffset.UtcNow }); await db.SaveChangesAsync();
        return Results.NoContent();
    }
    private static async Task<IResult> RemoveModerator(Guid userId, ClaimsPrincipal actor, UserManager<ReaderUser> users, AppDbContext db)
    {
        var target = await users.FindByIdAsync(userId.ToString()); if (target is null) return Results.NotFound();
        var result = await users.RemoveFromRoleAsync(target, "Moderator");
        if (!result.Succeeded) return Results.Conflict(new { error = "role_assignment_failed" });
        await RevokeSessions(target.Id, db);
        db.AuditRecords.Add(new AuditRecord { ActorId = Guid.Parse(actor.FindFirstValue(ClaimTypes.NameIdentifier)!), Action = "role.moderator.remove", EntityType = "user", EntityId = target.Id.ToString(), CreatedAt = DateTimeOffset.UtcNow }); await db.SaveChangesAsync();
        return Results.NoContent();
    }
    private static async Task RevokeSessions(Guid userId, AppDbContext db)
    {
        var sessions = await db.UserSessions.Where(x => x.UserId == userId && x.RevokedAt == null).ToListAsync();
        foreach (var session in sessions) session.RevokedAt = DateTimeOffset.UtcNow;
    }
}
