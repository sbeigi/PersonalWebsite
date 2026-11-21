using System.Security.Claims;
using System.Threading.RateLimiting;

namespace PersonalBranding.Api.Features;

/// <summary>Applies independent comment limits by IP and authenticated account.</summary>
public sealed class DiscussionAbuseLimiter : IDisposable
{
    private readonly PartitionedRateLimiter<HttpContext> limiter;
    public DiscussionAbuseLimiter()
    {
        var byIp = PartitionedRateLimiter.Create<HttpContext, string>(ctx => RateLimitPartition.GetFixedWindowLimiter(
            ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown-ip",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(1), QueueLimit = 0, AutoReplenishment = true }));
        var byAccount = PartitionedRateLimiter.Create<HttpContext, string>(ctx => RateLimitPartition.GetFixedWindowLimiter(
            ctx.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? $"anonymous:{ctx.Connection.RemoteIpAddress}",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1), QueueLimit = 0, AutoReplenishment = true }));
        limiter = PartitionedRateLimiter.CreateChained(byIp, byAccount);
    }
    public async ValueTask<bool> TryAcquireAsync(HttpContext context, CancellationToken cancellationToken)
    {
        using var lease = await limiter.AcquireAsync(context, 1, cancellationToken);
        return lease.IsAcquired;
    }
    public void Dispose() => limiter.Dispose();
}
