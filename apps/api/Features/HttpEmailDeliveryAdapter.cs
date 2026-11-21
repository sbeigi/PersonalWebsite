using System.Net;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace PersonalBranding.Api.Features;

/// <summary>
/// Optional HTTPS transactional mail gateway. It must honor Idempotency-Key and accept the documented envelope.
/// Disabled unless both Notifications:EnableRealEmailDelivery and provider URL/key are explicitly configured.
/// </summary>
public sealed class HttpEmailDeliveryAdapter(HttpClient http, IConfiguration config, OutboxPayloadProtector payloadProtector) : ITransactionalEmailDeliveryAdapter
{
    private readonly Uri? endpoint = Uri.TryCreate(config["Notifications:ProviderEndpoint"], UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps ? uri : null;
    private readonly string? apiKey = config["Notifications:ProviderApiKey"];
    public bool IsConfigured => endpoint is not null && !string.IsNullOrWhiteSpace(apiKey);

    public async Task<EmailDeliveryResult> DeliverAsync(Guid outboxMessageId, string protectedRecipient, string eventType, string protectedPayload, CancellationToken cancellationToken)
    {
        if (!IsConfigured) return new EmailDeliveryResult(EmailDeliveryOutcome.NotConfigured);
        string recipient;
        string payload;
        try { recipient = payloadProtector.Unprotect(protectedRecipient); payload = payloadProtector.Unprotect(protectedPayload); }
        catch (System.Security.Cryptography.CryptographicException) { return new EmailDeliveryResult(EmailDeliveryOutcome.PermanentFailure, "outbox_unprotect_failed"); }
        try
        {
            using var document = JsonDocument.Parse(payload);
            using var request = new HttpRequestMessage(HttpMethod.Post, endpoint);
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
            request.Headers.Add("Idempotency-Key", outboxMessageId.ToString("N"));
            request.Content = new StringContent(JsonSerializer.Serialize(new { messageId = outboxMessageId, to = recipient, eventType, data = document.RootElement }), Encoding.UTF8, "application/json");
            using var response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
            if (response.IsSuccessStatusCode) return new EmailDeliveryResult(EmailDeliveryOutcome.Delivered);
            var retryable = response.StatusCode is HttpStatusCode.RequestTimeout or (HttpStatusCode)425 or (HttpStatusCode)429 || (int)response.StatusCode >= 500;
            return new EmailDeliveryResult(retryable ? EmailDeliveryOutcome.RetryableFailure : EmailDeliveryOutcome.PermanentFailure, $"provider_http_{(int)response.StatusCode}");
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested) { throw; }
        catch (HttpRequestException) { return new EmailDeliveryResult(EmailDeliveryOutcome.RetryableFailure, "provider_unavailable"); }
        catch (TaskCanceledException) { return new EmailDeliveryResult(EmailDeliveryOutcome.RetryableFailure, "provider_timeout"); }
        catch (JsonException) { return new EmailDeliveryResult(EmailDeliveryOutcome.PermanentFailure, "outbox_payload_invalid"); }
    }
}
