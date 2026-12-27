export type Reference = { id: string | null; title: string; url: string; attribution: string | null };
export type ArticleMetadata = { authorName: string | null; coverMediaId: string | null; references: Reference[] };
export type SharedMetadata = { categoryId: string | null; seriesId: string | null; seriesOrder: number | null; tagIds: string[]; relatedContentIds: string[] };
export type TaxonomyKind = "categories" | "tags" | "series";
export type Taxonomy = { id: string; version: string; names: { locale: string; name: string }[] };
export const homeSectionKinds = ["Hero", "Profile", "Projects", "Articles", "Resources", "Contact"] as const;
export type HomeSectionKind = typeof homeSectionKinds[number];
export type HomeSection = { kind: HomeSectionKind; visible: boolean; mediaId: string | null; imageAlt: string | null };
export type HomeData = { heroSubtitle: string | null; profileIntroduction: string | null; contactLabel: string | null; contactHref: string | null; sections: HomeSection[] };

export type Career = { id: string | null; organization: string; role: string; startDate: string | null; endDate: string | null; responsibilities: string | null };
export type Skill = { id: string | null; name: string };
export type SkillGroup = Skill & { skills: Skill[] };
export const credentialKinds = ["Education", "Certification", "Teaching"] as const;
export type Credential = Omit<Career, "role" | "organization" | "responsibilities"> & {
  kind: typeof credentialKinds[number]; title: string; organization: string | null; description: string | null;
};
export type ProfessionalLink = { id: string | null; label: string; url: string };
export type AboutData = { career: Career[]; skillGroups: SkillGroup[]; credentials: Credential[]; links: ProfessionalLink[] };

export const projectFields = ["context", "problem", "role", "responsibilities", "constraints", "technologyStack", "architecture",
  "decisionsAndTradeoffs", "challengesAndImplementation", "verifiedOutcomes", "lessonsLearned"] as const;
export type ProjectText = Record<typeof projectFields[number], string | null>;
export type ProjectData = ProjectText & { coverMediaId: string | null };
export type ResourceData = { format: string | null; attribution: string | null };
export type StructuredData = { home: HomeData | null; about: AboutData | null; project: ProjectData | null; resource: ResourceData | null };

export type RelatedContent = { id: string; kind: "Page" | "Article" | "Project" | "Resource"; slug: string; title: string };
type TaxonomyName = { id: string; name: string };
export type PublicMetadata = {
  category: TaxonomyName | null; tags: TaxonomyName[]; series: (TaxonomyName & { order: number }) | null;
  related: RelatedContent[]; authorName: string | null; cover: string | null; coverAlt?: string | null; references: Omit<Reference, "id">[] | null; updatedAt: string;
};
export type PublicHomeSection = { kind: HomeSectionKind; imageAlt: string | null; image: string | null };
export type PublicDownload = { id: string; title: string; contentType: string; size: number; license: string; sha256: string; versionNumber: number; download: string };
export type PublicStructured = Omit<StructuredData, "home" | "project"> & {
  project: ProjectText | null;
  home: (Omit<HomeData, "sections"> & { sections: PublicHomeSection[] }) | null; download: PublicDownload | null;
};

export function publicMediaUrl(path: string | null | undefined): string | undefined {
  return path && /^\/api\/v1\/public\/(media\/[\da-f-]{36}|resources\/[\da-f-]{36}\/downloads\/[\da-f-]{36})$/i.test(path)
    ? path.replace("/api/v1/", "/api/backend/") : undefined;
}
