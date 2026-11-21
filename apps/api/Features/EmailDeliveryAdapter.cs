namespace PersonalBranding.Api.Features;

public enum EmailDeliveryOutcome { Delivered, NotConfigured, RetryableFailure, PermanentFailure }
public sealed record EmailDeliveryResult(EmailDeliveryOutcome Outcome, string? SafeErrorCode = null);

/// <summary>Provider seam for transactional/account messages. An adapter must be idempotent by outbox message ID.</summary>
public interface ITransactionalEmailDeliveryAdapter
{
    bool IsConfigured { get; }
    Task<EmailDeliveryResult> DeliverAsync(Guid outboxMessageId, string recipient, string eventType, string protectedPayload, CancellationToken cancellationToken);
}

/// <summary>Default honest adapter: it does not send and reports the external service as unconfigured.</summary>
public sealed class NotConfiguredEmailDeliveryAdapter : ITransactionalEmailDeliveryAdapter
{
    public bool IsConfigured => false;
    public Task<EmailDeliveryResult> DeliverAsync(Guid outboxMessageId, string recipient, string eventType, string protectedPayload, CancellationToken cancellationToken) => Task.FromResult(new EmailDeliveryResult(EmailDeliveryOutcome.NotConfigured));
}
