using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;

namespace PersonalBranding.Api.Features;

public interface ICaptchaVerifier { Task<bool> VerifyAsync(string token, string? remoteIp, CancellationToken ct); }
public sealed class TurnstileVerifier(HttpClient http, IConfiguration config, IWebHostEnvironment env) : ICaptchaVerifier
{
    public async Task<bool> VerifyAsync(string token, string? remoteIp, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(token) || token.Length > 2048) return false;
        var secret = config["Captcha:TurnstileSecret"];
        if (string.IsNullOrWhiteSpace(secret))
        {
            if (env.IsDevelopment() && config.GetValue<bool>("Captcha:EnableDevelopmentVerifier")) return token.StartsWith("local-test-", StringComparison.Ordinal) && Guid.TryParse(token[11..], out _);
            if (env.IsEnvironment("Testing") && config.GetValue<bool>("Captcha:EnableTestVerifier")) return token.StartsWith("test-captcha-", StringComparison.Ordinal) && Guid.TryParse(token[13..], out _);
            return false;
        }
        var expectedHostname = config["Captcha:ExpectedHostname"];
        if (string.IsNullOrWhiteSpace(expectedHostname)) return false;
        try
        {
            using var response = await http.PostAsJsonAsync("https://challenges.cloudflare.com/turnstile/v0/siteverify", new { secret, response = token, remoteip = remoteIp }, ct);
            if (!response.IsSuccessStatusCode) return false;
            var result = await response.Content.ReadFromJsonAsync<TurnstileResponse>(cancellationToken: ct);
            return result?.Success == true && string.Equals(result.Hostname, expectedHostname, StringComparison.OrdinalIgnoreCase);
        }
        catch (HttpRequestException) { return false; }
        catch (TaskCanceledException) { return false; }
    }
    private sealed record TurnstileResponse(bool Success, string? Hostname);
}
public static class CaptchaTokenHash
{
    public static string Hash(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}
