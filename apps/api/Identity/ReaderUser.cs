using Microsoft.AspNetCore.Identity;

namespace PersonalBranding.Api.Identity;

public sealed class ReaderUser : IdentityUser<Guid>
{
    public string DisplayName { get; set; } = string.Empty;
}

public sealed class ReaderRole : IdentityRole<Guid> { }

public sealed class UserSession
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public bool MfaVerified { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? RevokedAt { get; set; }
}
