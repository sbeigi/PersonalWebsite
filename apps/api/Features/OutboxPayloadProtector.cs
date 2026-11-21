using Microsoft.AspNetCore.DataProtection;

namespace PersonalBranding.Api.Features;

/// <summary>Encrypts bearer tokens and other private outbox payload fields at rest with ASP.NET Data Protection.</summary>
public sealed class OutboxPayloadProtector
{
    private const string Prefix = "dp1:";
    private readonly IDataProtector protector;
    public OutboxPayloadProtector(IDataProtectionProvider provider) => protector = provider.CreateProtector("PersonalBranding.OutboxPayload.v1");
    public string Protect(string payload) => Prefix + protector.Protect(payload);
    public string Unprotect(string payload) => payload.StartsWith(Prefix, StringComparison.Ordinal) ? protector.Unprotect(payload[Prefix.Length..]) : payload;
    public string RevealForLocalInspection(string payload) => Unprotect(payload);
}
