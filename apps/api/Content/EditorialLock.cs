using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using PersonalBranding.Api.Infrastructure;

namespace PersonalBranding.Api.Content;

/// <summary>Global editorial lock; all taxonomy and publication writers must acquire it before reading state.</summary>
public static class EditorialLock
{
    public const long LockId = 0x5042434D53454449;
    public static async Task<IDbContextTransaction> BeginAsync(AppDbContext db, CancellationToken ct)
    {
        var transaction = await db.Database.BeginTransactionAsync(ct);
        try
        {
            await db.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock({LockId})", ct);
            return transaction;
        }
        catch { await transaction.DisposeAsync(); throw; }
    }
}

public sealed class EditorialLockFilter : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var db = context.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
        await using var tx = await EditorialLock.BeginAsync(db, context.HttpContext.RequestAborted);
        var result = await next(context);
        if (result is IStatusCodeHttpResult { StatusCode: >= 400 }) return result;
        await tx.CommitAsync(context.HttpContext.RequestAborted);
        return result;
    }
}
