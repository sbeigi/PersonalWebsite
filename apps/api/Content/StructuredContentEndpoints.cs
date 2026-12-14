using System.Data;
using System.Security.Claims;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Infrastructure;

namespace PersonalBranding.Api.Content;

public sealed record HomeData(string? HeroSubtitle, string? ProfileIntroduction, string? ContactLabel,
    string? ContactHref, HomeSectionData[] Sections);
public sealed record HomeSectionData(string Kind, bool Visible, Guid? MediaId, string? ImageAlt);
public sealed record AboutData(CareerData[] Career, SkillGroupData[] SkillGroups,
    CredentialData[] Credentials, ProfessionalLinkData[] Links);
public sealed record CareerData(Guid? Id, string Organization, string Role, DateOnly? StartDate,
    DateOnly? EndDate, string? Responsibilities);
public sealed record SkillGroupData(Guid? Id, string Name, SkillData[] Skills);
public sealed record SkillData(Guid? Id, string Name);
public sealed record CredentialData(Guid? Id, string Kind, string Title, string? Organization, DateOnly? StartDate,
    DateOnly? EndDate, string? Description);
public sealed record ProfessionalLinkData(Guid? Id, string Label, string Url);
public sealed record ProjectData(string? Context, string? Problem, string? Role, string? Responsibilities, string? Constraints,
    string? TechnologyStack, string? Architecture, string? DecisionsAndTradeoffs, string? ChallengesAndImplementation,
    string? VerifiedOutcomes, string? LessonsLearned, Guid? CoverMediaId);
public sealed record ResourceData(string? Format, string? Attribution);
public sealed record StructuredData(
    [property: JsonRequired] HomeData? Home,
    [property: JsonRequired] AboutData? About,
    [property: JsonRequired] ProjectData? Project,
    [property: JsonRequired] ResourceData? Resource);

public static partial class ContentEndpoints
{
    private static async Task<IResult> ReadStructured(Guid id, string locale, AppDbContext db, CancellationToken ct)
    {
        if (!Locales.Contains(locale)) return Results.NotFound();
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct);
        var row = await db.ContentVariants.AsNoTracking().Include(x => x.ContentItem)
            .SingleOrDefaultAsync(x => x.ContentItemId == id && x.Locale == locale, ct);
        if (row is null || StructureKind(row) is null) return Results.NotFound();
        var structured = await LoadStructured(db, row, ct);
        await tx.CommitAsync(ct);
        return Results.Ok(new { row.Version, sharedVersion = row.ContentItem.Version, structured });
    }

    private static async Task<IResult> WriteStructured(Guid id, string locale, StructuredData request,
        [FromHeader(Name = "If-Match")] string? match, ClaimsPrincipal actor, AppDbContext db, CancellationToken ct)
    {
        if (!Locales.Contains(locale)) return Results.NotFound();
        if (!Guid.TryParse(match?.Trim('"'), out var expected) || expected == Guid.Empty) return Results.StatusCode(428);
        var row = await db.ContentVariants.Include(x => x.ContentItem)
            .SingleOrDefaultAsync(x => x.ContentItemId == id && x.Locale == locale, ct);
        if (row is null) return Results.NotFound();
        if (row.Version != expected) return Results.Conflict(new { error = "version_conflict", currentVersion = row.Version });
        if (row.Status is not (PublicationStatus.Draft or PublicationStatus.Review))
            return Results.Conflict(new { error = "invalid_workflow_transition" });

        try
        {
            if (!await ApplyStructured(db, row, request, ct)) return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["structured"] = ["Check content kind, collection limits, required fields, dates, links and public images."]
            });
            row.Status = PublicationStatus.Draft;
            row.UpdatedAt = DateTimeOffset.UtcNow;
            row.Version = Guid.NewGuid();
            Touch(row.ContentItem, row.UpdatedAt);
            db.AuditRecords.Add(Audit(actor, "content.structured.update", id, row.UpdatedAt));
            await ContentSnapshots.Save(db, [row], actor, row.UpdatedAt, ct);
        }
        catch (DbUpdateConcurrencyException) { return Results.Conflict(new { error = "version_conflict" }); }
        return Results.Ok(new { id, locale, row.Version, sharedVersion = row.ContentItem.Version, status = row.Status.ToString() });
    }

    private static string? StructureKind(ContentVariant row) => row.ContentItem.Kind switch
    {
        ContentKind.Page when row.Slug is "home" or "about" => row.Slug,
        ContentKind.Project => "project",
        ContentKind.Resource => "resource",
        _ => null
    };

    internal static async Task<StructuredData?> LoadStructured(AppDbContext db, ContentVariant row, CancellationToken ct)
    {
        var id = row.Id;
        switch (StructureKind(row))
        {
            case "home":
                var home = await db.Set<HomeContent>().AsNoTracking().SingleOrDefaultAsync(x => x.ContentVariantId == id, ct);
                var sections = await db.Set<HomeSection>().AsNoTracking().Where(x => x.ContentVariantId == id)
                    .OrderBy(x => x.DisplayOrder).Select(x => new HomeSectionData(x.Kind.ToString(), x.Visible, x.MediaId, x.ImageAlt)).ToArrayAsync(ct);
                return new(home is null && sections.Length == 0 ? null
                    : new(home?.HeroSubtitle, home?.ProfileIntroduction, home?.ContactLabel, home?.ContactHref, sections), null, null, null);
            case "about":
                var career = await db.Set<CareerEntry>().AsNoTracking().Where(x => x.ContentVariantId == id)
                    .OrderBy(x => x.DisplayOrder).Select(x => new CareerData(x.Id, x.Organization, x.Role, x.StartDate, x.EndDate, x.Responsibilities)).ToArrayAsync(ct);
                var groups = await db.Set<SkillGroup>().AsNoTracking().Where(x => x.ContentVariantId == id).OrderBy(x => x.DisplayOrder).ToArrayAsync(ct);
                var groupIds = groups.Select(x => x.Id).ToArray();
                var skills = await db.Set<SkillEntry>().AsNoTracking().Where(x => groupIds.Contains(x.SkillGroupId)).OrderBy(x => x.DisplayOrder).ToArrayAsync(ct);
                var byGroup = skills.ToLookup(x => x.SkillGroupId);
                var credentials = await db.Set<CredentialEntry>().AsNoTracking().Where(x => x.ContentVariantId == id).OrderBy(x => x.DisplayOrder).ThenBy(x => x.Kind).ThenBy(x => x.Id)
                    .Select(x => new CredentialData(x.Id, x.Kind.ToString(), x.Title, x.Organization, x.StartDate, x.EndDate, x.Description)).ToArrayAsync(ct);
                var links = await db.Set<ProfessionalLink>().AsNoTracking().Where(x => x.ContentVariantId == id).OrderBy(x => x.DisplayOrder)
                    .Select(x => new ProfessionalLinkData(x.Id, x.Label, x.Url)).ToArrayAsync(ct);
                return new(null, new(career, groups.Select(x => new SkillGroupData(x.Id, x.Name,
                    byGroup[x.Id].Select(s => new SkillData(s.Id, s.Name)).ToArray())).ToArray(), credentials, links), null, null);
            case "project":
                return new(null, null, await db.Set<ProjectDetails>().AsNoTracking().Where(x => x.ContentVariantId == id)
                    .Select(x => new ProjectData(x.Context, x.Problem, x.Role, x.Responsibilities, x.Constraints, x.TechnologyStack,
                        x.Architecture, x.DecisionsAndTradeoffs, x.ChallengesAndImplementation, x.VerifiedOutcomes, x.LessonsLearned, row.CoverMediaId)).SingleOrDefaultAsync(ct), null);
            case "resource":
                return new(null, null, null, await db.Set<ResourceDetails>().AsNoTracking().Where(x => x.ContentVariantId == id)
                    .Select(x => new ResourceData(x.Format, x.Attribution)).SingleOrDefaultAsync(ct));
            default: return null;
        }
    }

    private static async Task<bool> ApplyStructured(AppDbContext db, ContentVariant row, StructuredData request, CancellationToken ct,
        bool restoring = false)
    {
        var kind = StructureKind(row);
        if (kind is null || (request.Home is not null && kind != "home") || (request.About is not null && kind != "about")
            || (request.Project is not null && kind != "project") || (request.Resource is not null && kind != "resource")) return false;

        switch (kind)
        {
            case "home": return await ApplyHome(db, row.Id, request.Home, ct);
            case "about": return await ApplyAbout(db, row.Id, request.About ?? new([], [], [], []), ct, restoring);
            case "project":
                if (request.Project is { } p && new[] { p.Context, p.Problem, p.Role, p.Responsibilities, p.Constraints, p.TechnologyStack,
                    p.Architecture, p.DecisionsAndTradeoffs, p.ChallengesAndImplementation, p.VerifiedOutcomes, p.LessonsLearned }.Any(x => x?.Length > 20000))
                    return false;
                if (request.Project?.CoverMediaId is Guid cover && !await IsPublicImage(db, cover, ct)) return false;
                row.CoverMediaId = request.Project?.CoverMediaId;
                var project = await db.Set<ProjectDetails>().FindAsync([row.Id], ct);
                if (request.Project is null) { if (project is not null) db.Remove(project); return true; }
                if (project is null) { project = new() { ContentVariantId = row.Id }; db.Add(project); }
                db.Entry(project).CurrentValues.SetValues(request.Project);
                return true;
            case "resource":
                if (request.Resource is { } r && (r.Format?.Length > 100 || r.Attribution?.Length > 500)) return false;
                var resource = await db.Set<ResourceDetails>().FindAsync([row.Id], ct);
                if (request.Resource is null) { if (resource is not null) db.Remove(resource); return true; }
                if (resource is null) { resource = new() { ContentVariantId = row.Id }; db.Add(resource); }
                db.Entry(resource).CurrentValues.SetValues(request.Resource);
                return true;
            default: return false;
        }
    }

    private static bool NamedEnum<T>(string? value) where T : struct, Enum =>
        value is not null && Enum.GetNames<T>().Contains(value, StringComparer.Ordinal);

    private static async Task<bool> ApplyHome(AppDbContext db, Guid id, HomeData? input, CancellationToken ct)
    {
        var sections = input is null ? [] : input.Sections;
        if (sections is not { Length: <= 6 } || sections.Any(x => x is null || !NamedEnum<HomeSectionKind>(x.Kind) || x.ImageAlt?.Length > 500
            || (x.MediaId.HasValue && string.IsNullOrWhiteSpace(x.ImageAlt)))
            || sections.Select(x => x.Kind).Distinct().Count() != sections.Length
            || input is not null && (input.HeroSubtitle?.Length > 1000 || input.ProfileIntroduction?.Length > 10000
                || input.ContactLabel?.Length > 240 || input.ContactHref?.Length > 500
                || !IsSafeUrl(input.ContactHref) || string.IsNullOrWhiteSpace(input.ContactLabel) != string.IsNullOrWhiteSpace(input.ContactHref)))
            return false;
        var media = sections.Where(x => x.MediaId.HasValue).Select(x => x.MediaId!.Value).Distinct();
        foreach (var image in media)
            if (!await IsPublicImage(db, image, ct)) return false;

        var stored = await db.Set<HomeSection>().Where(x => x.ContentVariantId == id).ToListAsync(ct);
        var home = await db.Set<HomeContent>().FindAsync([id], ct);
        db.RemoveRange(stored.Where(x => !sections.Any(y => y.Kind == x.Kind.ToString())));
        await StageOrder(db, stored, ct);
        if (input is null) { if (home is not null) db.Remove(home); return true; }
        if (home is null) { home = new() { ContentVariantId = id }; db.Add(home); }
        db.Entry(home).CurrentValues.SetValues(input);
        for (var i = 0; i < sections.Length; i++)
        {
            var section = sections[i];
            var parsed = Enum.Parse<HomeSectionKind>(section.Kind);
            var entry = stored.Find(x => x.Kind == parsed);
            if (entry is null) { entry = new() { ContentVariantId = id, Kind = parsed }; db.Add(entry); }
            entry.DisplayOrder = i;
            entry.Visible = section.Visible;
            entry.MediaId = section.MediaId;
            entry.ImageAlt = section.ImageAlt;
        }
        return true;
    }

    // Move retained positions out of the final range before assigning reordered positions.
    // The editorial transaction keeps the staging update invisible to callers.
    private static async Task StageOrder<T>(AppDbContext db, IEnumerable<T> existingRows, CancellationToken ct) where T : class
    {
        var entries = existingRows.Select(db.Entry).ToArray();
        var occupied = entries.Select(x => x.Property<int>("DisplayOrder").CurrentValue).ToHashSet();
        var positions = entries.Where(x => x.State != EntityState.Deleted)
            .Select(x => x.Property<int>("DisplayOrder")).ToArray();
        if (positions.Length > 0)
        {
            // All supported final arrays have fewer than 100 entries. Allocate temporary
            // nonnegative values above that range while avoiding every persisted position,
            // including rows scheduled for deletion (EF may stage updates before deletes).
            long candidate = 100;
            foreach (var position in positions)
            {
                while (candidate <= int.MaxValue && occupied.Contains((int)candidate)) candidate++;
                if (candidate > int.MaxValue) throw new InvalidOperationException("Editorial ordering is outside the supported range.");
                position.CurrentValue = (int)candidate;
                occupied.Add((int)candidate);
                candidate++;
            }
        }
        await db.SaveChangesAsync(ct);
    }

    private static bool ValidRows<T>(T[]? rows, Func<T, Guid?> id, Func<T, bool> valid, int max = 50) where T : class =>
        rows is not null && rows.Length <= max && rows.All(x => x is not null && id(x) != Guid.Empty && valid(x))
        && rows.Where(x => id(x).HasValue).Select(id).Distinct().Count() == rows.Count(x => id(x).HasValue);

    private static bool Required(string? text) => !string.IsNullOrWhiteSpace(text) && text.Trim().Length <= 240;
    private static bool ValidDates(DateOnly? start, DateOnly? end) => start is null || end is null || start <= end;

    private static async Task<bool> ApplyAbout(AppDbContext db, Guid id, AboutData input, CancellationToken ct, bool restoring)
    {
        if (!ValidRows(input.Career, x => x.Id, x => Required(x.Organization) && Required(x.Role) && x.Responsibilities?.Length is null or <= 20000 && ValidDates(x.StartDate, x.EndDate))
            || !ValidRows(input.SkillGroups, x => x.Id, x => Required(x.Name) && ValidRows(x.Skills, s => s.Id, s => Required(s.Name), 30), 20)
            || !ValidRows(input.Credentials, x => x.Id, x => NamedEnum<CredentialKind>(x.Kind) && Required(x.Title)
                && x.Organization?.Length is null or <= 240 && x.Description?.Length is null or <= 20000 && ValidDates(x.StartDate, x.EndDate))
            || !ValidRows(input.Links, x => x.Id, x => Required(x.Label) && SafeExternalUrl(x.Url))) return false;
        var allSkillIds = input.SkillGroups.SelectMany(x => x.Skills).Where(x => x.Id.HasValue).Select(x => x.Id!.Value).ToArray();
        if (allSkillIds.Distinct().Count() != allSkillIds.Length) return false;

        var career = await db.Set<CareerEntry>().Where(x => x.ContentVariantId == id).ToListAsync(ct);
        var groups = await db.Set<SkillGroup>().Where(x => x.ContentVariantId == id).ToListAsync(ct);
        var credentials = await db.Set<CredentialEntry>().Where(x => x.ContentVariantId == id).ToListAsync(ct);
        var links = await db.Set<ProfessionalLink>().Where(x => x.ContentVariantId == id).ToListAsync(ct);
        if (!await ReplaceOrdered(db, career, input.Career, x => x.Id, x => x.Id, key => new CareerEntry { Id = key, ContentVariantId = id },
            (row, value) => { row.Organization = value.Organization.Trim(); row.Role = value.Role.Trim(); row.StartDate = value.StartDate; row.EndDate = value.EndDate; row.Responsibilities = value.Responsibilities; }, ct, restoring)
            || !await ReplaceOrdered(db, credentials, input.Credentials, x => x.Id, x => x.Id, key => new CredentialEntry { Id = key, ContentVariantId = id },
            (row, value) => { row.Kind = Enum.Parse<CredentialKind>(value.Kind); row.Title = value.Title.Trim(); row.Organization = value.Organization; row.StartDate = value.StartDate; row.EndDate = value.EndDate; row.Description = value.Description; }, ct, restoring)
            || !await ReplaceOrdered(db, links, input.Links, x => x.Id, x => x.Id, key => new ProfessionalLink { Id = key, ContentVariantId = id },
            (row, value) => { row.Label = value.Label.Trim(); row.Url = value.Url.Trim(); }, ct, restoring)) return false;

        var groupKeys = input.SkillGroups.Select(x => x with { Id = x.Id ?? Guid.NewGuid() }).ToArray();
        // New groups have no requested identity. Historical restoration may reinsert its own IDs.
        var generated = groupKeys.Where((_, i) => input.SkillGroups[i].Id is null).Select(x => x.Id!.Value).ToHashSet();
        if (!await ReplaceOrdered(db, groups, groupKeys, x => x.Id, x => x.Id, key => new SkillGroup { Id = key, ContentVariantId = id },
            (row, value) => row.Name = value.Name.Trim(), ct, restoring, generated)) return false;
        await db.SaveChangesAsync(ct);
        var groupIds = groupKeys.Select(x => x.Id!.Value).ToArray();
        var skills = await db.Set<SkillEntry>().Where(x => groupIds.Contains(x.SkillGroupId)).ToListAsync(ct);
        foreach (var group in groupKeys)
            if (!await ReplaceOrdered(db, skills.Where(x => x.SkillGroupId == group.Id).ToList(), group.Skills, x => x.Id, x => x.Id,
                key => new SkillEntry { Id = key, SkillGroupId = group.Id!.Value },
                (row, value) => row.Name = value.Name.Trim(), ct, restoring)) return false;
        return true;
    }

    private static async Task<bool> ReplaceOrdered<T, TInput>(AppDbContext db, List<T> oldRows, TInput[] inputs,
        Func<T, Guid> key, Func<TInput, Guid?> inputKey, Func<Guid, T> make, Action<T, TInput> apply,
        CancellationToken ct, bool restoring, HashSet<Guid>? generated = null) where T : class
    {
        var old = oldRows.ToDictionary(key);
        var retained = inputs.Select(inputKey).OfType<Guid>().ToHashSet();
        var missing = retained.Where(x => !old.ContainsKey(x) && generated?.Contains(x) != true).ToArray();
        if (missing.Length > 0 && (!restoring || await db.Set<T>().AnyAsync(x => missing.Contains(EF.Property<Guid>(x, "Id")), ct))) return false;

        db.RemoveRange(oldRows.Where(x => !retained.Contains(key(x))));
        await StageOrder(db, oldRows, ct);
        for (var i = 0; i < inputs.Length; i++)
        {
            var input = inputs[i];
            if (inputKey(input) is not Guid id || !old.TryGetValue(id, out var row))
            {
                row = make(inputKey(input) ?? Guid.NewGuid());
                db.Add(row);
            }
            apply(row, input);
            db.Entry(row).Property<int>("DisplayOrder").CurrentValue = i;
        }
        return true;
    }
}
