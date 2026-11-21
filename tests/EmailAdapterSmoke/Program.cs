using System.Net;
using System.Text;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Configuration;
using PersonalBranding.Api.Features;

var scratch = Path.Combine(Path.GetTempPath(), $"personalwebsite-email-adapter-{Guid.NewGuid():N}");
Directory.CreateDirectory(scratch);
var passed = 0;
try
{
    var dataProtection = DataProtectionProvider.Create(new DirectoryInfo(Path.Combine(scratch, "keys")));
    var protector = new OutboxPayloadProtector(dataProtection);
    var id = Guid.NewGuid();
    var encryptedRecipient = protector.Protect("reader@example.test");
    var payloadText = "{\"resetToken\":\"private-bearer-token\"}";
    var encryptedPayload = protector.Protect(payloadText);

    var idleHandler = new RecordingHandler(HttpStatusCode.OK);
    var idleConfig = Config();
    var idleAdapter = new HttpEmailDeliveryAdapter(new HttpClient(idleHandler), idleConfig, protector);
    Assert(!idleAdapter.IsConfigured, "adapter defaults to unconfigured");
    var idleResult = await idleAdapter.DeliverAsync(id, encryptedRecipient, "PasswordReset", encryptedPayload, CancellationToken.None);
    Assert(idleResult.Outcome == EmailDeliveryOutcome.NotConfigured && idleHandler.CallCount == 0, "unconfigured delivery makes no HTTP request");
    passed++;

    var httpHandler = new RecordingHandler(HttpStatusCode.OK);
    var httpConfig = Config(("Notifications:ProviderEndpoint", "http://127.0.0.1:9/email"), ("Notifications:ProviderApiKey", "secret-api-key"));
    var httpAdapter = new HttpEmailDeliveryAdapter(new HttpClient(httpHandler), httpConfig, protector);
    Assert(!httpAdapter.IsConfigured, "plain HTTP endpoint is rejected");
    var httpResult = await httpAdapter.DeliverAsync(id, encryptedRecipient, "PasswordReset", encryptedPayload, CancellationToken.None);
    Assert(httpResult.Outcome == EmailDeliveryOutcome.NotConfigured && httpHandler.CallCount == 0, "HTTP endpoint is never called");
    passed++;

    foreach (var (status, expected) in new[]
    {
        (HttpStatusCode.OK, EmailDeliveryOutcome.Delivered),
        (HttpStatusCode.NoContent, EmailDeliveryOutcome.Delivered),
        (HttpStatusCode.TooManyRequests, EmailDeliveryOutcome.RetryableFailure),
        (HttpStatusCode.ServiceUnavailable, EmailDeliveryOutcome.RetryableFailure),
        (HttpStatusCode.BadRequest, EmailDeliveryOutcome.PermanentFailure),
        (HttpStatusCode.UnprocessableEntity, EmailDeliveryOutcome.PermanentFailure),
    })
    {
        var handler = new RecordingHandler(status, "private-response-body");
        var config = Config(("Notifications:ProviderEndpoint", "https://mail-provider.invalid/v1/send"), ("Notifications:ProviderApiKey", "secret-api-key"));
        var adapter = new HttpEmailDeliveryAdapter(new HttpClient(handler), config, protector);
        Assert(adapter.IsConfigured, $"HTTPS configured for {(int)status}");
        var result = await adapter.DeliverAsync(id, encryptedRecipient, "PasswordReset", encryptedPayload, CancellationToken.None);
        Assert(result.Outcome == expected, $"HTTP {(int)status} maps to {expected}");
        Assert(handler.CallCount == 1, $"one mocked request for HTTP {(int)status}");
        Assert(handler.Method == HttpMethod.Post && handler.RequestUri == new Uri("https://mail-provider.invalid/v1/send"), "provider receives the configured HTTPS POST");
        Assert(handler.IdempotencyKey == id.ToString("N"), "outbox ID is sent as Idempotency-Key");
        Assert(handler.Authorization == "Bearer secret-api-key", "configured bearer credential is sent only to the HTTPS provider");
        Assert(handler.Body?.Contains("reader@example.test", StringComparison.Ordinal) == true && handler.Body.Contains("private-bearer-token", StringComparison.Ordinal), "protected recipient and event payload are decrypted into the provider envelope");
        Assert(result.SafeErrorCode?.Contains("private-response-body", StringComparison.Ordinal) != true, "provider response body is not surfaced as an error");
        if (expected == EmailDeliveryOutcome.RetryableFailure || expected == EmailDeliveryOutcome.PermanentFailure)
            Assert(result.SafeErrorCode == $"provider_http_{(int)status}", $"HTTP {(int)status} returns a status-only safe error code");
        passed++;
    }

    var apiRoot = FindRepositoryRoot();
    var programSource = await File.ReadAllTextAsync(Path.Combine(apiRoot, "apps", "api", "Program.cs"));
    Assert(programSource.Contains("enableRealEmailDelivery && (!builder.Environment.IsProduction() || !builder.Configuration.GetValue<bool>(\"Notifications:LiveEmailApproved\"))", StringComparison.Ordinal), "live email requires Production and explicit approval");
    Assert(programSource.Contains("providerUri.Scheme != Uri.UriSchemeHttps", StringComparison.Ordinal) && programSource.Contains("Notifications:ProviderApiKey", StringComparison.Ordinal), "startup gate requires HTTPS and an injected API key");
    Assert(programSource.Contains("if (enableRealEmailDelivery) builder.Services.AddHostedService<ProviderOutboxWorker>()", StringComparison.Ordinal), "provider delivery worker starts only when explicitly enabled");
    passed++;

    var adapterSource = await File.ReadAllTextAsync(Path.Combine(apiRoot, "apps", "api", "Features", "HttpEmailDeliveryAdapter.cs"));
    Assert(!adapterSource.Contains("ILogger", StringComparison.Ordinal) && !adapterSource.Contains("Console.", StringComparison.Ordinal) && !adapterSource.Contains("Log.", StringComparison.Ordinal), "adapter has no logger or direct logging calls");
    passed++;

    Console.WriteLine($"PASS {passed} HTTP email adapter assertions (all HTTP handled by an in-process mock; no network calls).");
}
finally
{
    Directory.Delete(scratch, recursive: true);
}

static IConfiguration Config(params (string Key, string Value)[] values)
{
    var data = new Dictionary<string, string?>();
    foreach (var (key, value) in values) data[key] = value;
    return new ConfigurationBuilder().AddInMemoryCollection(data).Build();
}

static string FindRepositoryRoot()
{
    for (var current = new DirectoryInfo(AppContext.BaseDirectory); current is not null; current = current.Parent)
        if (File.Exists(Path.Combine(current.FullName, "apps", "api", "Program.cs"))) return current.FullName;
    throw new DirectoryNotFoundException("Could not locate the repository root containing apps/api/Program.cs.");
}

static void Assert(bool condition, string label)
{
    if (!condition) throw new InvalidOperationException($"FAIL {label}");
    Console.WriteLine($"PASS {label}");
}

sealed class RecordingHandler(HttpStatusCode status, string? responseBody = null) : HttpMessageHandler
{
    public int CallCount { get; private set; }
    public HttpMethod? Method { get; private set; }
    public Uri? RequestUri { get; private set; }
    public string? IdempotencyKey { get; private set; }
    public string? Authorization { get; private set; }
    public string? Body { get; private set; }

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        CallCount++;
        Method = request.Method;
        RequestUri = request.RequestUri;
        IdempotencyKey = request.Headers.TryGetValues("Idempotency-Key", out var keys) ? keys.Single() : null;
        Authorization = request.Headers.Authorization?.ToString();
        Body = request.Content is null ? null : await request.Content.ReadAsStringAsync(cancellationToken);
        return new HttpResponseMessage(status) { Content = new StringContent(responseBody ?? "", Encoding.UTF8, "text/plain") };
    }
}
