using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.DataProtection;
using System.Security.Cryptography.X509Certificates;
using PersonalBranding.Api.Content;
using PersonalBranding.Api.Identity;
using PersonalBranding.Api.Infrastructure;
using PersonalBranding.Api.Features;
using PersonalBranding.Api.Media;

var builder = WebApplication.CreateBuilder(args);
var allowedHostNames = (builder.Configuration["AllowedHosts"] ?? "*").Split(';', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
if (builder.Environment.IsProduction() && (allowedHostNames.Length == 0 || allowedHostNames.Any(x => x == "*"))) throw new InvalidOperationException("AllowedHosts must be explicitly restricted in Production.");

var configuredKeyRingPath = builder.Configuration["Security:DataProtectionKeysPath"];
if (builder.Environment.IsProduction() && string.IsNullOrWhiteSpace(configuredKeyRingPath))
    throw new InvalidOperationException("Security:DataProtectionKeysPath must point to a persistent protected directory in Production.");
if (!string.IsNullOrWhiteSpace(configuredKeyRingPath) && !Path.IsPathFullyQualified(configuredKeyRingPath))
    throw new InvalidOperationException("Security:DataProtectionKeysPath must be absolute.");
var allowInsecureTrustedProxyHttp = builder.Configuration.GetValue<bool>("Security:AllowInsecureTrustedProxyHttp");
var trustedProxyAddresses = builder.Configuration.GetSection("Security:TrustedProxyAddresses").Get<string[]>() ?? [];
var trustedProxyHosts = builder.Configuration.GetSection("Security:TrustedProxyHosts").Get<string[]>() ?? [];
if (allowInsecureTrustedProxyHttp && !builder.Environment.IsDevelopment()) throw new InvalidOperationException("Security:AllowInsecureTrustedProxyHttp is Development-only.");
if (allowInsecureTrustedProxyHttp && (trustedProxyAddresses.Length == 0 || trustedProxyHosts.Length == 0 || trustedProxyAddresses.Any(x => !System.Net.IPAddress.TryParse(x, out _)))) throw new InvalidOperationException("Trusted proxy HTTP requires exact trusted IP addresses and hosts.");
var enableRealEmailDelivery = builder.Configuration.GetValue<bool>("Notifications:EnableRealEmailDelivery");
if (enableRealEmailDelivery && (!builder.Environment.IsProduction() || !builder.Configuration.GetValue<bool>("Notifications:LiveEmailApproved"))) throw new InvalidOperationException("Live email delivery requires Production plus explicit Notifications:LiveEmailApproved=true.");
if (enableRealEmailDelivery && (!Uri.TryCreate(builder.Configuration["Notifications:ProviderEndpoint"], UriKind.Absolute, out var providerUri) || providerUri.Scheme != Uri.UriSchemeHttps || string.IsNullOrWhiteSpace(builder.Configuration["Notifications:ProviderApiKey"]))) throw new InvalidOperationException("Live email delivery requires a valid HTTPS provider endpoint and injected provider API key.");
var fallbackKeyRoot = builder.Environment.IsDevelopment()
    ? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PersonalBranding", "ApiDataProtectionKeys")
    : Path.Combine(Path.GetTempPath(), "PersonalBranding", "ApiDataProtectionKeys", builder.Environment.EnvironmentName);
var keyRingPath = Path.GetFullPath(string.IsNullOrWhiteSpace(configuredKeyRingPath) ? fallbackKeyRoot : configuredKeyRingPath);
var webRoot = Path.GetFullPath(builder.Environment.WebRootPath ?? Path.Combine(builder.Environment.ContentRootPath, "wwwroot"));
var keyRelativePath = Path.GetRelativePath(webRoot, keyRingPath);
if (keyRelativePath == "." || (!Path.IsPathRooted(keyRelativePath) && keyRelativePath != ".." && !keyRelativePath.StartsWith($"..{Path.DirectorySeparatorChar}", StringComparison.Ordinal) && !keyRelativePath.StartsWith($"..{Path.AltDirectorySeparatorChar}", StringComparison.Ordinal)))
    throw new InvalidOperationException("Security:DataProtectionKeysPath must resolve outside the web root.");
try
{
    Directory.CreateDirectory(keyRingPath);
    if (!OperatingSystem.IsWindows()) File.SetUnixFileMode(keyRingPath, UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.UserExecute);
    var probe = Path.Combine(keyRingPath, $".write-check-{Guid.NewGuid():N}");
    using (var stream = new FileStream(probe, FileMode.CreateNew, FileAccess.Write, FileShare.None)) stream.WriteByte(0);
    File.Delete(probe);
}
catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
{
    throw new InvalidOperationException("The configured Data Protection key ring directory must be writable by the API process.", ex);
}
var certificatePath = builder.Configuration["Security:DataProtectionCertificatePath"];
var certificatePassword = builder.Configuration["Security:DataProtectionCertificatePassword"];
if (builder.Environment.IsProduction() && (string.IsNullOrWhiteSpace(certificatePath) || string.IsNullOrWhiteSpace(certificatePassword)))
    throw new InvalidOperationException("Production requires Security:DataProtectionCertificatePath and its injected password to encrypt the persisted Data Protection key ring.");
X509Certificate2? keyEncryptionCertificate = null;
if (!string.IsNullOrWhiteSpace(certificatePath))
{
    if (!Path.IsPathFullyQualified(certificatePath) || !File.Exists(certificatePath)) throw new InvalidOperationException("Security:DataProtectionCertificatePath must be an absolute readable certificate file.");
    keyEncryptionCertificate = X509CertificateLoader.LoadPkcs12FromFile(certificatePath, certificatePassword, X509KeyStorageFlags.EphemeralKeySet);
}
var dataProtection = builder.Services.AddDataProtection().SetApplicationName("PersonalBranding.Api").PersistKeysToFileSystem(new DirectoryInfo(keyRingPath));
if (keyEncryptionCertificate is not null) dataProtection.ProtectKeysWithCertificate(keyEncryptionCertificate);

builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<ProblemDetailsExceptionHandler>();
builder.Services.AddOpenApi();

var connectionString = builder.Configuration.GetConnectionString("Database");
if (string.IsNullOrWhiteSpace(connectionString))
    throw new InvalidOperationException("ConnectionStrings:Database must be configured.");

builder.Services.AddDbContext<AppDbContext>(options => options.UseNpgsql(connectionString));
builder.Services.AddIdentityCore<ReaderUser>(options =>
{
    options.User.RequireUniqueEmail = true;
    options.SignIn.RequireConfirmedEmail = true;
    options.Password.RequiredLength = 12;
    options.Password.RequireDigit = true;
    options.Password.RequireUppercase = true;
    options.Password.RequireLowercase = true;
    options.Password.RequireNonAlphanumeric = true;
    options.Lockout.MaxFailedAccessAttempts = 5;
    options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
    options.Tokens.EmailConfirmationTokenProvider = TokenOptions.DefaultEmailProvider;
})
    .AddRoles<ReaderRole>()
    .AddEntityFrameworkStores<AppDbContext>()
    .AddSignInManager()
    .AddDefaultTokenProviders();
builder.Services.AddAuthentication(IdentityConstants.ApplicationScheme).AddIdentityCookies();
builder.Services.Configure<IdentityOptions>(options => options.Tokens.EmailConfirmationTokenProvider = TokenOptions.DefaultEmailProvider);
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "pb.session";
    options.Cookie.HttpOnly = true;
    options.Cookie.SecurePolicy = (builder.Environment.IsDevelopment() || builder.Environment.IsEnvironment("Testing")) && builder.Configuration.GetValue<bool>("Security:AllowInsecureLoopbackCookies") ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
    options.Cookie.SameSite = SameSiteMode.Lax;
    options.ExpireTimeSpan = TimeSpan.FromHours(12);
    options.SlidingExpiration = false;
    options.Events.OnValidatePrincipal = async context =>
    {
        if (!Guid.TryParse(context.Principal?.FindFirst("sid")?.Value, out var sid)) { context.RejectPrincipal(); return; }
        var db = context.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
        var active = await db.UserSessions.AsNoTracking().AnyAsync(x => x.Id == sid && x.RevokedAt == null && x.ExpiresAt > DateTimeOffset.UtcNow);
        if (!active) { context.RejectPrincipal(); await context.HttpContext.SignOutAsync(IdentityConstants.ApplicationScheme); }
    };
    options.Events.OnRedirectToLogin = context => { context.Response.StatusCode = StatusCodes.Status401Unauthorized; return Task.CompletedTask; };
    options.Events.OnRedirectToAccessDenied = context => { context.Response.StatusCode = StatusCodes.Status403Forbidden; return Task.CompletedTask; };
});
builder.Services.AddAntiforgery(options => { options.HeaderName = "X-CSRF-TOKEN"; options.Cookie.Name = "pb.csrf"; options.Cookie.HttpOnly = true; options.Cookie.SecurePolicy = (builder.Environment.IsDevelopment() || builder.Environment.IsEnvironment("Testing")) && builder.Configuration.GetValue<bool>("Security:AllowInsecureLoopbackCookies") ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always; options.Cookie.SameSite = SameSiteMode.Lax; });
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("PrivilegedMfa", policy => policy.RequireRole("Admin", "Moderator").RequireClaim("amr", "mfa").AddRequirements(new MfaSessionRequirement()));
    options.AddPolicy("AdminMfa", policy => policy.RequireRole("Admin").RequireClaim("amr", "mfa").AddRequirements(new MfaSessionRequirement()));
    options.AddPolicy("ModeratorMfa", policy => policy.RequireRole("Admin", "Moderator").RequireClaim("amr", "mfa").AddRequirements(new MfaSessionRequirement()));
});
builder.Services.AddScoped<Microsoft.AspNetCore.Authorization.IAuthorizationHandler, MfaSessionHandler>();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("auth", ctx => RateLimitPartition.GetFixedWindowLimiter(ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown", _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    options.AddPolicy("write", ctx => RateLimitPartition.GetFixedWindowLimiter(ctx.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown", _ => new FixedWindowRateLimiterOptions { PermitLimit = 8, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});
builder.Services.AddHttpClient<ICaptchaVerifier, TurnstileVerifier>(client => client.Timeout = TimeSpan.FromSeconds(5));
builder.Services.AddSingleton<DiscussionAbuseLimiter>();
builder.Services.AddSingleton<SensitiveAuthLimiter>();
builder.Services.AddSingleton<OutboxPayloadProtector>();
builder.Services.AddHttpClient<ITransactionalEmailDeliveryAdapter, HttpEmailDeliveryAdapter>(client => client.Timeout = TimeSpan.FromSeconds(8));
builder.Services.AddSingleton<ILocalMediaStorage, LocalMediaStorage>();
builder.Services.AddHostedService<ContactRetentionWorker>();
builder.Services.Configure<FormOptions>(options => options.MultipartBodyLengthLimit = (builder.Configuration.GetValue<long?>("Media:MaxUploadBytes") ?? 25L * 1024 * 1024) + 1024 * 1024);
if ((builder.Environment.IsDevelopment() || builder.Environment.IsEnvironment("Testing")) && builder.Configuration.GetValue<bool>("Notifications:EnableLocalTestSink")) builder.Services.AddHostedService<LocalTestOutboxWorker>();
if (enableRealEmailDelivery) builder.Services.AddHostedService<ProviderOutboxWorker>();
builder.Services.AddHealthChecks()
    .AddCheck("self", () => HealthCheckResult.Healthy(), tags: ["live"])
    .AddCheck<DatabaseHealthCheck>("database", tags: ["ready"]);

var app = builder.Build();
app.UseExceptionHandler();
app.UseRouting();
app.Use(async (ctx, next) =>
{
    if (!allowedHostNames.Contains("*") && !allowedHostNames.Contains(ctx.Request.Host.Host, StringComparer.OrdinalIgnoreCase)) { ctx.Response.StatusCode = StatusCodes.Status400BadRequest; await ctx.Response.WriteAsJsonAsync(new { error = "host_rejected" }); return; }
    if (ctx.Request.Path.StartsWithSegments("/api/v1/auth") || ctx.Request.Path.StartsWithSegments("/api/v1/admin") || ctx.Request.Path.StartsWithSegments("/api/v1/content")) ctx.Response.Headers.CacheControl = "no-store";
    await next();
});
app.UseAuthentication();
app.UseRateLimiter();
app.UseAuthorization();

// Double-submit validation uses ASP.NET antiforgery tokens for all state-changing API calls.
app.Use(async (ctx, next) =>
{
    var remoteIp = ctx.Connection.RemoteIpAddress;
    var normalizedRemoteIp = remoteIp?.IsIPv4MappedToIPv6 == true ? remoteIp.MapToIPv4() : remoteIp;
    var loopbackClient = normalizedRemoteIp is not null && System.Net.IPAddress.IsLoopback(normalizedRemoteIp) && (ctx.Request.Host.Host.Equals("localhost", StringComparison.OrdinalIgnoreCase) || System.Net.IPAddress.TryParse(ctx.Request.Host.Host, out var hostIp) && System.Net.IPAddress.IsLoopback(hostIp));
    var permitsLoopbackHttp = (builder.Environment.IsDevelopment() || builder.Environment.IsEnvironment("Testing")) && builder.Configuration.GetValue<bool>("Security:AllowInsecureLoopbackCookies");
    var developmentHealthProbe = builder.Environment.IsDevelopment() && (ctx.Request.Path.StartsWithSegments("/health/live") || ctx.Request.Path.StartsWithSegments("/health/ready"));
    var trustedPrivateProxy = allowInsecureTrustedProxyHttp && normalizedRemoteIp is not null && ctx.Request.Path.StartsWithSegments("/api/v1") && trustedProxyHosts.Contains(ctx.Request.Host.Value, StringComparer.OrdinalIgnoreCase) && trustedProxyAddresses.Any(x => System.Net.IPAddress.TryParse(x, out var trustedIp) && trustedIp.Equals(normalizedRemoteIp));
    if (!ctx.Request.IsHttps && (builder.Environment.IsProduction() || builder.Environment.IsEnvironment("Testing") && !(permitsLoopbackHttp && loopbackClient) || builder.Environment.IsDevelopment() && !loopbackClient && !trustedPrivateProxy && !developmentHealthProbe))
    { ctx.Response.StatusCode = StatusCodes.Status400BadRequest; await ctx.Response.WriteAsJsonAsync(new { error = "insecure_transport_rejected" }); return; }
    if (ctx.Request.Path.StartsWithSegments("/api/v1") && ctx.Request.Headers.Origin.Count > 0)
    {
        var origin = ctx.Request.Headers.Origin.ToString();
        var sameOrigin = Uri.TryCreate(origin, UriKind.Absolute, out var parsedOrigin) && parsedOrigin.Scheme == ctx.Request.Scheme && parsedOrigin.Authority.Equals(ctx.Request.Host.Value, StringComparison.OrdinalIgnoreCase);
        var allowed = builder.Configuration.GetSection("Security:AllowedOrigins").Get<string[]>() ?? [];
        if (!sameOrigin && !allowed.Contains(origin, StringComparer.OrdinalIgnoreCase)) { ctx.Response.StatusCode = StatusCodes.Status403Forbidden; await ctx.Response.WriteAsJsonAsync(new { error = "origin_rejected" }); return; }
    }
    if (ctx.Request.Path.StartsWithSegments("/api/v1") && HttpMethods.IsGet(ctx.Request.Method) is false && HttpMethods.IsHead(ctx.Request.Method) is false && HttpMethods.IsOptions(ctx.Request.Method) is false)
    {
        try { await ctx.RequestServices.GetRequiredService<Microsoft.AspNetCore.Antiforgery.IAntiforgery>().ValidateRequestAsync(ctx); }
        catch (Microsoft.AspNetCore.Antiforgery.AntiforgeryValidationException) { ctx.Response.StatusCode = StatusCodes.Status400BadRequest; await ctx.Response.WriteAsJsonAsync(new { error = "csrf_validation_failed" }); return; }
    }
    await next();
});

if (app.Environment.IsDevelopment()) app.MapOpenApi();

app.MapHealthChecks("/health/live", new HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("live")
});
app.MapHealthChecks("/health/ready", new HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("ready")
});
app.MapAuthEndpoints();
app.MapRoleEndpoints();
app.MapContentEndpoints();
app.MapTaxonomyEndpoints();
app.MapDiscussionEndpoints();
app.MapLifecycleEndpoints();
app.MapAnalyticsEndpoints();
app.MapMediaEndpoints();
if (app.Environment.IsEnvironment("Testing")) app.MapGet("/health/test-environment", () => Results.Ok(new { environment = "Testing", captchaProviderConfigured = !string.IsNullOrWhiteSpace(app.Configuration["Captcha:TurnstileSecret"]) }));

// Database changes are deliberately opt-in. Compose and production startup never mutate schema implicitly.
if (app.Configuration.GetValue<bool>("Database:MigrateOnStartup"))
{
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await db.Database.MigrateAsync();
}

// Optional one-time first-admin provisioning, explicitly enabled with injected BootstrapAdmin config plus opt-in migrations.
var bootstrapUsername = app.Configuration["BootstrapAdmin:Username"];
var bootstrapEmail = app.Configuration["BootstrapAdmin:Email"];
var bootstrapPassword = app.Configuration["BootstrapAdmin:Password"];
if (!string.IsNullOrWhiteSpace(bootstrapUsername) || !string.IsNullOrWhiteSpace(bootstrapEmail) || !string.IsNullOrWhiteSpace(bootstrapPassword))
{
    if (string.IsNullOrWhiteSpace(bootstrapUsername) || string.IsNullOrWhiteSpace(bootstrapEmail) || string.IsNullOrWhiteSpace(bootstrapPassword)) throw new InvalidOperationException("BootstrapAdmin requires Username, Email, and Password together.");
    if (!app.Configuration.GetValue<bool>("Database:MigrateOnStartup")) throw new InvalidOperationException("BootstrapAdmin requires Database:MigrateOnStartup=true for this one-time provisioning run.");
    await using var scope = app.Services.CreateAsyncScope();
    var users = scope.ServiceProvider.GetRequiredService<UserManager<ReaderUser>>();
    var roles = scope.ServiceProvider.GetRequiredService<RoleManager<ReaderRole>>();
    var existingAdmin = await users.FindByNameAsync(bootstrapUsername);
    if (existingAdmin is not null)
    {
        if (!await users.IsInRoleAsync(existingAdmin, "Admin")) throw new InvalidOperationException("BootstrapAdmin username already exists; existing accounts are never promoted automatically.");
    }
    else
    {
    foreach (var roleName in new[] { "Admin", "Moderator" }) if (!await roles.RoleExistsAsync(roleName)) await roles.CreateAsync(new ReaderRole { Name = roleName });
    var admin = new ReaderUser { Id = Guid.NewGuid(), UserName = bootstrapUsername, Email = bootstrapEmail, DisplayName = bootstrapUsername, EmailConfirmed = true };
    var created = await users.CreateAsync(admin, bootstrapPassword);
    if (!created.Succeeded) throw new InvalidOperationException("BootstrapAdmin account creation failed; check password policy and unique email.");
    var assigned = await users.AddToRoleAsync(admin, "Admin");
    if (!assigned.Succeeded) throw new InvalidOperationException("BootstrapAdmin role assignment failed.");
    }
}

app.Run();

public partial class Program;
