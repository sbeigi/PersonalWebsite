namespace PersonalBranding.Api.Content;

// Every record belongs to one localized variant and is published with it.
public sealed class HomeContent
{
    public Guid ContentVariantId { get; set; }
    public string? HeroSubtitle { get; set; }
    public string? ProfileIntroduction { get; set; }
    public string? ContactLabel { get; set; }
    public string? ContactHref { get; set; }
}
public enum HomeSectionKind { Hero, Profile, Projects, Articles, Resources, Contact }
public sealed class HomeSection
{
    public Guid ContentVariantId { get; set; }
    public HomeSectionKind Kind { get; set; }
    public bool Visible { get; set; }
    public int DisplayOrder { get; set; }
    public Guid? MediaId { get; set; }
    public string? ImageAlt { get; set; }
}
public sealed class ProjectDetails
{
    public Guid ContentVariantId { get; set; }
    public string? Context { get; set; }
    public string? Problem { get; set; }
    public string? Role { get; set; }
    public string? Responsibilities { get; set; }
    public string? Constraints { get; set; }
    public string? TechnologyStack { get; set; }
    public string? Architecture { get; set; }
    public string? DecisionsAndTradeoffs { get; set; }
    public string? ChallengesAndImplementation { get; set; }
    public string? VerifiedOutcomes { get; set; }
    public string? LessonsLearned { get; set; }
}
public sealed class ResourceDetails
{
    public Guid ContentVariantId { get; set; }
    public string? Format { get; set; }
    public string? Attribution { get; set; }
}
public sealed class CareerEntry
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ContentVariantId { get; set; }
    public int DisplayOrder { get; set; }
    public string Organization { get; set; } = "";
    public string Role { get; set; } = "";
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public string? Responsibilities { get; set; }
}
public sealed class SkillGroup
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ContentVariantId { get; set; }
    public int DisplayOrder { get; set; }
    public string Name { get; set; } = "";
}
public sealed class SkillEntry { public Guid Id { get; set; } = Guid.NewGuid(); public Guid SkillGroupId { get; set; } public int DisplayOrder { get; set; } public string Name { get; set; } = ""; }
public enum CredentialKind { Education, Certification, Teaching }
public sealed class CredentialEntry
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ContentVariantId { get; set; }
    public CredentialKind Kind { get; set; }
    public int DisplayOrder { get; set; }
    public string Title { get; set; } = "";
    public string? Organization { get; set; }
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public string? Description { get; set; }
}
public sealed class ProfessionalLink { public Guid Id { get; set; } = Guid.NewGuid(); public Guid ContentVariantId { get; set; } public int DisplayOrder { get; set; } public string Label { get; set; } = ""; public string Url { get; set; } = ""; }
