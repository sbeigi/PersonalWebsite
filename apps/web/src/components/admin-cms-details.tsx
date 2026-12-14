"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { cmsText, type CmsLabel } from "@/i18n/cms-copy";
import type { Locale } from "@/i18n/locales";
import { credentialKinds, homeSectionKinds, projectFields, type AboutData, type ArticleMetadata, type Career,
  type Credential, type HomeData, type HomeSection, type ProjectData, type ProfessionalLink, type Reference,
  type SharedMetadata, type Skill, type SkillGroup, type StructuredData } from "@/content/cms-contract";
import { allAdminContent, allCmsPages, cmsError, readCms, writeCms, type Choice } from "@/content/admin-cms-client";
import { loadTaxonomy, taxonomyName } from "@/components/admin-taxonomy";

type Translate = (key: CmsLabel) => string;
type Item = { id: string; variantId?: string; locale: Locale; kind: string; slug: string; status: string; version: string };
type AssignmentData = SharedMetadata & { sharedVersion: string };
type Lookup = { categories: Choice[]; tags: Choice[]; series: Choice[]; content: Choice[]; media: Choice[] };
type Media = { id: string; title: string; visibility: string; archivedAt: string | null; contentType: string; resourceContentVariantId: string | null };
type VersionInfo = { id: string; title: string; versionNumber: number; visibility: string; archivedAt: string | null };
type PanelData = { assignments: AssignmentData; article?: ArticleMetadata; structured?: StructuredData; options: Lookup; files: VersionInfo[] };

function Field({ label, value, set, max = 240, type = "text", required = false, multiline = false }: {
  label: string; value: string | null; set: (value: string) => void; max?: number; type?: string; required?: boolean; multiline?: boolean;
}) {
  const props = { value: value ?? "", maxLength: max, required, onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(event.target.value) };
  return <label>{label}{multiline ? <textarea {...props} rows={3} /> : <input {...props} type={type} />}</label>;
}

function ChoiceField({ text, field, choices, value, set }: {
  text: Translate; field: CmsLabel; choices: Choice[]; value: string | null; set: (value: string | null) => void;
}) {
  return <label>{text(field)}<select value={value ?? ""} onChange={event => set(event.target.value || null)}>
    <option value="">{text("none")}</option>
    {value && !choices.some(item => item.id === value) && <option value={value}>{value}</option>}
    {choices.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
  </select></label>;
}

function Ordered<T>({ text, field, items, set, empty, render, max = 50 }: {
  text: Translate; field: CmsLabel; items: T[]; set: (items: T[]) => void; empty: () => T;
  render: (item: T, change: (item: T) => void) => ReactNode; max?: number;
}) {
  function move(index: number, position: number) {
    const next = [...items];
    [next[index], next[position]] = [next[position], next[index]];
    set(next);
  }
  return <fieldset className="cms-ordered">
    <legend>{text(field)}</legend>
    {items.map((item, index) => <fieldset key={index}>
      <legend>{index + 1}</legend>
      {render(item, value => set(items.map((entry, i) => i === index ? value : entry)))}
      <div className="admin-actions">
        <button type="button" className="account-secondary" disabled={index === 0} onClick={() => move(index, index - 1)}>{text("up")}</button>
        <button type="button" className="account-secondary" disabled={index === items.length - 1} onClick={() => move(index, index + 1)}>{text("down")}</button>
        <button type="button" className="account-secondary" onClick={() => set(items.filter((_, i) => i !== index))}>{text("remove")}</button>
      </div>
    </fieldset>)}
    {items.length < max && <button type="button" className="account-secondary" onClick={() => set([...items, empty()])}>{text("add")}</button>}
  </fieldset>;
}

function AssignmentFields({ item, value, set, choices, text }: { item: Item; value: AssignmentData; set: (value: AssignmentData) => void; choices: Lookup; text: Translate }) {
  return <>
    <ChoiceField text={text} field="category" choices={choices.categories} value={value.categoryId} set={categoryId => set({ ...value, categoryId })} />
    <label>{text("tags")}<select multiple value={value.tagIds} onChange={event => set({
      ...value, tagIds: Array.from(event.target.selectedOptions, option => option.value),
    })}>{choices.tags.map(option => <option value={option.id} key={option.id}>{option.label}</option>)}</select></label>
    {item.kind === "Article" && <>
      <ChoiceField text={text} field="series" choices={choices.series} value={value.seriesId}
        set={seriesId => set({ ...value, seriesId, seriesOrder: seriesId ? value.seriesOrder ?? 1 : null })} />
      {value.seriesId && <label>{text("order")}<input type="number" min={1} max={10000} required value={value.seriesOrder ?? ""}
        onChange={event => set({ ...value, seriesOrder: event.target.valueAsNumber || null })} /></label>}
    </>}
    <Ordered text={text} field="related" items={value.relatedContentIds} set={relatedContentIds => set({ ...value, relatedContentIds })} empty={() => ""}
      render={(id, change) => <ChoiceField text={text} field="related" choices={choices.content.filter(entry => entry.id === id || !value.relatedContentIds.includes(entry.id))}
        value={id} set={next => change(next ?? "")} />} />
  </>;
}

function ArticleFields({ text, value, set, media }: { text: Translate; value: ArticleMetadata; set: (value: ArticleMetadata) => void; media: Choice[] }) {
  return <>
    <Field label={text("author")} value={value.authorName} set={authorName => set({ ...value, authorName })} />
    <ChoiceField text={text} field="cover" choices={media} value={value.coverMediaId} set={coverMediaId => set({ ...value, coverMediaId })} />
    <Ordered<Reference> text={text} field="references" items={value.references} set={references => set({ ...value, references })}
      empty={() => ({ id: null, title: "", url: "", attribution: null })} render={(item, change) => <>
        <Field label={text("title")} value={item.title} set={title => change({ ...item, title })} required />
        <Field label={text("url")} type="url" max={2048} value={item.url} set={url => change({ ...item, url })} required />
        <Field label={text("attribution")} max={500} value={item.attribution} set={attribution => change({ ...item, attribution })} />
      </>} />
  </>;
}

const defaultHome: HomeData = { heroSubtitle: null, profileIntroduction: null, contactLabel: null, contactHref: null,
  sections: homeSectionKinds.map(kind => ({ kind, visible: true, mediaId: null, imageAlt: null })) };
const defaultAbout: AboutData = { career: [], skillGroups: [], credentials: [], links: [] };

function HomeFields({ text, value, set, media }: { text: Translate; value: HomeData; set: (value: HomeData) => void; media: Choice[] }) {
  return <>
    <Field label={text("heroSubtitle")} max={1000} value={value.heroSubtitle} set={heroSubtitle => set({ ...value, heroSubtitle })} />
    <Field label={text("profileIntroduction")} max={10000} multiline value={value.profileIntroduction} set={profileIntroduction => set({ ...value, profileIntroduction })} />
    <Field label={text("contactLabel")} value={value.contactLabel} set={contactLabel => set({ ...value, contactLabel })} />
    <Field label={text("contactHref")} max={500} value={value.contactHref} set={contactHref => set({ ...value, contactHref })} />
    <Ordered<HomeSection> text={text} field="structured" items={value.sections} max={6} set={sections => set({ ...value, sections })}
      empty={() => ({ kind: homeSectionKinds.find(kind => !value.sections.some(item => item.kind === kind))!, visible: true, mediaId: null, imageAlt: null })}
      render={(section, change) => <>
        <label>{text("name")}<select value={section.kind} onChange={event => change({ ...section, kind: event.target.value as HomeSection["kind"] })}>
          {homeSectionKinds.filter(kind => kind === section.kind || !value.sections.some(item => item.kind === kind))
            .map(kind => <option key={kind} value={kind}>{text(kind)}</option>)}
        </select></label>
        <label className="account-checkbox"><input type="checkbox" checked={section.visible} onChange={event => change({ ...section, visible: event.target.checked })} />{text("visible")}</label>
        <ChoiceField text={text} field="media" choices={media} value={section.mediaId} set={mediaId => change({ ...section, mediaId })} />
        <Field label={text("imageAlt")} max={500} value={section.imageAlt} set={imageAlt => change({ ...section, imageAlt })} required={Boolean(section.mediaId)} />
      </>} />
  </>;
}

function DateFields<T extends { startDate: string | null; endDate: string | null }>({ text, item, change }: { text: Translate; item: T; change: (value: T) => void }) {
  return <>
    <Field type="date" label={text("startDate")} value={item.startDate} set={value => change({ ...item, startDate: value || null })} />
    <Field type="date" label={text("endDate")} value={item.endDate} set={value => change({ ...item, endDate: value || null })} />
  </>;
}

function AboutFields({ text, value, set }: { text: Translate; value: AboutData; set: (value: AboutData) => void }) {
  return <>
    <Ordered<Career> text={text} field="career" items={value.career} set={career => set({ ...value, career })}
      empty={() => ({ id: null, organization: "", role: "", startDate: null, endDate: null, responsibilities: null })}
      render={(item, change) => <>
        <Field label={text("organization")} required value={item.organization} set={organization => change({ ...item, organization })} />
        <Field label={text("role")} required value={item.role} set={role => change({ ...item, role })} />
        <DateFields text={text} item={item} change={change} />
        <Field label={text("responsibilities")} multiline max={20000} value={item.responsibilities} set={responsibilities => change({ ...item, responsibilities })} />
      </>} />
    <Ordered<SkillGroup> text={text} field="skillGroups" items={value.skillGroups} set={skillGroups => set({ ...value, skillGroups })}
      max={20} empty={() => ({ id: null, name: "", skills: [] })}
      render={(group, change) => <>
        <Field label={text("name")} required value={group.name} set={name => change({ ...group, name })} />
        <Ordered<Skill> text={text} field="skills" items={group.skills} set={skills => change({ ...group, skills })} max={30}
          empty={() => ({ id: null, name: "" })}
          render={(skill, update) => <Field label={text("name")} required value={skill.name} set={name => update({ ...skill, name })} />} />
      </>} />
    <Ordered<Credential> text={text} field="credentials" items={value.credentials} set={credentials => set({ ...value, credentials })}
      empty={() => ({ id: null, kind: "Education", title: "", organization: null, startDate: null, endDate: null, description: null })}
      render={(item, change) => <>
        <label>{text("credentials")}<select value={item.kind} onChange={event => change({ ...item, kind: event.target.value as Credential["kind"] })}>
          {credentialKinds.map(kind => <option key={kind} value={kind}>{text(kind)}</option>)}
        </select></label>
        <Field label={text("title")} required value={item.title} set={title => change({ ...item, title })} />
        <Field label={text("organization")} value={item.organization} set={organization => change({ ...item, organization })} />
        <DateFields text={text} item={item} change={change} />
        <Field label={text("description")} multiline max={20000} value={item.description} set={description => change({ ...item, description })} />
      </>} />
    <Ordered<ProfessionalLink> text={text} field="links" items={value.links} set={links => set({ ...value, links })}
      empty={() => ({ id: null, label: "", url: "" })} render={(item, change) => <>
        <Field label={text("name")} required value={item.label} set={label => change({ ...item, label })} />
        <Field label={text("url")} required max={2048} type="url" value={item.url} set={url => change({ ...item, url })} />
      </>} />
  </>;
}

function StructuredFields({ item, text, value, set, media }: { item: Item; text: Translate; value: StructuredData; set: (value: StructuredData) => void; media: Choice[] }) {
  if (item.kind === "Page" && item.slug === "home")
    return <HomeFields text={text} value={value.home ?? defaultHome} set={home => set({ ...value, home })} media={media} />;
  if (item.kind === "Page" && item.slug === "about")
    return <AboutFields text={text} value={value.about ?? defaultAbout} set={about => set({ ...value, about })} />;
  if (item.kind === "Project") {
    const project = value.project ?? { ...Object.fromEntries(projectFields.map(key => [key, null])), coverMediaId: null } as ProjectData;
    return <>
      <ChoiceField text={text} field="cover" choices={media} value={project.coverMediaId}
        set={coverMediaId => set({ ...value, project: { ...project, coverMediaId } })} />
      {projectFields.map(field => <Field key={field} label={text(field)} value={project[field]} multiline max={20000}
        set={input => set({ ...value, project: { ...project, [field]: input } })} />)}
    </>;
  }
  const resource = value.resource ?? { format: null, attribution: null };
  return <>
    <Field label={text("format")} value={resource.format} max={100} set={format => set({ ...value, resource: { ...resource, format } })} />
    <Field label={text("attribution")} value={resource.attribution} max={500} set={attribution => set({ ...value, resource: { ...resource, attribution } })} />
  </>;
}

export function AdminCmsDetails({ item, locale, confirmSwitch, onCommit, onDirty }: {
  item: Item; locale: Locale; confirmSwitch: () => boolean;
  onCommit: () => Promise<void>; onDirty: (dirty: boolean) => void;
}) {
  const text: Translate = key => cmsText(locale, key);
  const [refresh, setRefresh] = useState(0);
  const [loaded, setLoaded] = useState<PanelData | null>(null);
  const [data, setData] = useState<PanelData | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { id, kind, slug, variantId, version, locale: language } = item;
  const path = `content/${id}/${language}`;
  const hasStructure = ["Project", "Resource"].includes(kind) || kind === "Page" && ["home", "about"].includes(slug);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const [assignments, article, structured, categories, tags, series, content, media, files] = await Promise.all([
        readCms<AssignmentData>(path, signal),
        kind === "Article" ? readCms<{ metadata: ArticleMetadata }>(`${path}/article`, signal) : undefined,
        hasStructure ? readCms<{ structured: StructuredData }>(`${path}/structured`, signal) : undefined,
        loadTaxonomy("categories", signal), loadTaxonomy("tags", signal), loadTaxonomy("series", signal),
        allAdminContent<{ id: string; title: string; locale: Locale }>(new URLSearchParams(), signal),
        kind === "Article" || kind === "Project" || slug === "home"
          ? allCmsPages<Media>((page, pageSize) => `admin/media?page=${page}&pageSize=${pageSize}&publicImages=true`, signal)
          : [],
        kind === "Resource" && variantId ? readCms<VersionInfo[]>(`admin/resources/${variantId}/versions`, signal) : [],
      ]);
      if (signal.aborted) return;
      const toChoices = (rows: typeof categories) => rows.map(row => ({ id: row.id, label: taxonomyName(row, locale) }));
      const related = new Map<string, Choice>();
      for (const entry of content) {
        if (entry.id !== id && (!related.has(entry.id) || entry.locale === language))
          related.set(entry.id, { id: entry.id, label: `${entry.title} (${entry.locale})` });
      }
      const result = {
        assignments: { sharedVersion: assignments.sharedVersion, categoryId: assignments.categoryId, tagIds: assignments.tagIds,
          seriesId: assignments.seriesId, seriesOrder: assignments.seriesOrder, relatedContentIds: assignments.relatedContentIds },
        article: article?.metadata, structured: structured?.structured, files,
        options: { categories: toChoices(categories), tags: toChoices(tags), series: toChoices(series), content: [...related.values()],
          media: media.filter(x => x.visibility === "Public" && !x.archivedAt && !x.resourceContentVariantId && x.contentType.startsWith("image/"))
            .map(x => ({ id: x.id, label: x.title })) },
      };
      setLoaded(result);
      setData(result);
    }
    void load().catch(error => { if (!signal.aborted) setError(cmsError(locale, error)); });
    return () => controller.abort();
  }, [path, kind, slug, hasStructure, id, language, locale, refresh, variantId]);

  function change<K extends "assignments" | "article" | "structured">(key: K, value: PanelData[K]) {
    if (!data || !loaded) return;
    const updated = { ...data, [key]: value };
    setData(updated);
    onDirty((["assignments", "article", "structured"] as const).some(section => JSON.stringify(loaded[section]) !== JSON.stringify(updated[section])));
  }

  async function save(event: FormEvent<HTMLFormElement>, section: "assignments" | "article" | "structured") {
    event.preventDefault();
    if (!data || !loaded || !confirmSwitch()) return;
    if ((["assignments", "article", "structured"] as const).some(key => key !== section && JSON.stringify(loaded[key]) !== JSON.stringify(data[key]))
      && !window.confirm(text("discard"))) return;
    setError(""); setBusy(true);
    try {
      if (section === "assignments") {
        const { categoryId, tagIds, seriesId, seriesOrder, relatedContentIds, sharedVersion } = data.assignments;
        await writeCms(`content/${id}/shared`, "PUT", { categoryId, tagIds, seriesId, seriesOrder, relatedContentIds }, sharedVersion);
      } else {
        await writeCms(`${path}/${section}`, "PUT", data[section], version);
      }
      onDirty(false);
      await onCommit();
    } catch (error) { setError(cmsError(locale, error)); }
    finally { setBusy(false); }
  }

  const readOnly = item.status === "Published" || item.status === "Archived";
  return <section className="cms-panel">
    {error && <p role="alert" className="account-error">{error}</p>}
    {!data && !error && <p role="status">{text("loading")}</p>}
    {error && <button type="button" className="account-secondary" onClick={() => {
      if (data !== loaded && !window.confirm(text("discard"))) return;
      setError(""); setLoaded(null); setData(null); onDirty(false); setRefresh(value => value + 1);
    }}>{text("reload")}</button>}
    {data && loaded && <>
      <details>
        <summary>{text("shared")}</summary>
        <form className="admin-editor-form cms-panel" onSubmit={event => void save(event, "assignments")}>
          {item.status === "Published" && <p>{text("publishedBlock")}</p>}
          <fieldset disabled={busy || item.status === "Published"}>
            <AssignmentFields item={item} text={text} value={data.assignments} choices={data.options} set={value => change("assignments", value)} />
            <button type="submit" className="account-submit" disabled={JSON.stringify(data.assignments) === JSON.stringify(loaded.assignments)}>{text("save")}</button>
          </fieldset>
        </form>
      </details>
      {data.article && <details>
        <summary>{text("article")}</summary>
        <form className="admin-editor-form cms-panel" onSubmit={event => void save(event, "article")}>
          <fieldset disabled={busy || readOnly}>
            <ArticleFields text={text} value={data.article} media={data.options.media} set={value => change("article", value)} />
            <button type="submit" className="account-submit" disabled={JSON.stringify(data.article) === JSON.stringify(loaded.article)}>{text("save")}</button>
          </fieldset>
        </form>
      </details>}
      {data.structured && <details>
        <summary>{text("structured")}</summary>
        <form className="admin-editor-form cms-panel" onSubmit={event => void save(event, "structured")}>
          <fieldset disabled={busy || readOnly}>
            <StructuredFields item={item} text={text} value={data.structured} media={data.options.media} set={value => change("structured", value)} />
            <button type="submit" className="account-submit" disabled={JSON.stringify(data.structured) === JSON.stringify(loaded.structured)}>{text("save")}</button>
          </fieldset>
        </form>
      </details>}
      {kind === "Resource" && <section>
        <h3>{text("media")}</h3>
        <Link href={`/${locale}/admin/media`}>{text("media")}</Link>
        {data.files.length > 0 && <ul>{data.files.map(file => (
          <li key={file.id}>{file.title} · {text("version")} {file.versionNumber} · {file.archivedAt ? text("Archived") : file.visibility === "Public" ? text("Published") : text("Draft")}</li>
        ))}</ul>}
      </section>}
    </>}
    <button type="button" className="account-secondary" onClick={() => {
      if (data !== loaded && !window.confirm(text("discard"))) return;
      setError(""); setLoaded(null); setData(null); onDirty(false); setRefresh(value => value + 1);
    }}>{text("reload")}</button>
  </section>;
}
