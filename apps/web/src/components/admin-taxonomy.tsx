"use client";
import { useEffect, useState, type FormEvent } from "react";
import { cmsText } from "@/i18n/cms-copy";
import { locales, type Locale } from "@/i18n/locales";
import type { Taxonomy, TaxonomyKind } from "@/content/cms-contract";
import { cmsError, readCms, writeCms } from "@/content/admin-cms-client";

export const taxonomyKinds = ["categories", "tags", "series"] as const;
const blank = { fa: "", en: "", tr: "" };

export async function loadTaxonomy(kind: TaxonomyKind, signal?: AbortSignal) {
  const items: Taxonomy[] = [];
  for (let page = 1; ; page++) {
    const list = await readCms<Taxonomy[]>(`admin/taxonomy/${kind}?page=${page}&pageSize=100`, signal);
    items.push(...list);
    if (list.length < 100) return items;
  }
}

export function taxonomyName(row: Taxonomy, locale: Locale) {
  return row.names.find(name => name.locale === locale)?.name ?? row.names.map(name => `${name.name} (${name.locale})`).join(" / ");
}

export function AdminTaxonomy({ locale, onChange }: { locale: Locale; onChange: () => void }) {
  const [kind, setKind] = useState<TaxonomyKind>("categories");
  const [selected, setSelected] = useState<Taxonomy | null>(null);
  const [names, setNames] = useState(blank);
  const [items, setItems] = useState<Taxonomy[] | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const text = (key: Parameters<typeof cmsText>[1]) => cmsText(locale, key);
  const original = Object.fromEntries(locales.map(language => [language, selected?.names.find(name => name.locale === language)?.name ?? ""]));
  const dirty = locales.some(language => names[language] !== original[language]);
  const endpoint = `admin/taxonomy/${kind}`;

  useEffect(() => {
    const controller = new AbortController();
    void loadTaxonomy(kind, controller.signal).then(result => { if (!controller.signal.aborted) setItems(result); })
      .catch(error => { if (!controller.signal.aborted) setError(cmsError(locale, error)); });
    return () => controller.abort();
  }, [kind, locale, refresh]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function select(row: Taxonomy | null) {
    if (dirty && !window.confirm(text("discard"))) return;
    setSelected(row);
    setNames({ fa: "", en: "", tr: "", ...Object.fromEntries(row?.names.map(name => [name.locale, name.name]) ?? []) });
    setError("");
    setMessage("");
  }

  async function mutate(event: FormEvent<HTMLFormElement> | null, remove = false) {
    event?.preventDefault();
    if (remove && (!selected || !window.confirm(text("deleteConfirm")))) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const current = selected ? `${endpoint}/${selected.id}` : endpoint;
      const body = { names: locales.filter(language => names[language].trim()).map(language => ({ locale: language, name: names[language] })) };
      await writeCms(current, remove ? "DELETE" : selected ? "PUT" : "POST", remove ? undefined : body, selected?.version);
      setSelected(null); setNames(blank); setMessage(text("saved")); setRefresh(value => value + 1);
      onChange();
    } catch (error) {
      setError(cmsError(locale, error));
    } finally { setBusy(false); }
  }

  return <section className="admin-content-workspace">
    <details>
      <summary>{text("categories")} · {text("tags")} · {text("series")}</summary>
      <form className="admin-editor-form cms-panel" onSubmit={event => void mutate(event)}>
        <fieldset disabled={busy}>
          <div className="admin-editor-controls">
            <label>{text("category")}<select value={kind} onChange={event => {
              if (dirty && !window.confirm(text("discard"))) return;
              setKind(event.target.value as TaxonomyKind); setSelected(null); setNames(blank); setItems(null); setError(""); setMessage("");
            }}>{taxonomyKinds.map(value => <option key={value} value={value}>{text(value)}</option>)}</select></label>
            <label>{text("name")}<select value={selected?.id ?? ""} onChange={event => select(items?.find(row => row.id === event.target.value) ?? null)}>
              <option value="">{text("add")}</option>
              {items?.map(row => <option key={row.id} value={row.id}>{taxonomyName(row, locale)}</option>)}
            </select></label>
          </div>
          {items === null && !error && <p role="status">{text("loading")}</p>}
          {items?.length === 0 && <p>{text("empty")}</p>}
          {locales.map(language => <label key={language} htmlFor={`taxonomy-name-${language}`}>{text("name")} ({language})
            <input id={`taxonomy-name-${language}`} lang={language} dir={language === "fa" ? "rtl" : "ltr"}
              value={names[language]} maxLength={kind === "series" ? 240 : 120}
              onChange={event => setNames({ ...names, [language]: event.target.value })} />
          </label>)}
          <div className="admin-actions">
            <button type="submit" className="account-submit" disabled={!dirty || !Object.values(names).some(value => value.trim())}>{text("save")}</button>
            {selected && <button type="button" className="account-secondary" onClick={() => void mutate(null, true)}>{text("remove")}</button>}
            <button type="button" className="account-secondary" onClick={() => {
              if (dirty && !window.confirm(text("discard"))) return;
              setSelected(null); setNames(blank); setItems(null); setError(""); setRefresh(value => value + 1);
            }}>{text("reload")}</button>
          </div>
        </fieldset>
        {message && <p role="status">{message}</p>}
        {error && <p role="alert" className="account-error">{error}</p>}
      </form>
    </details>
  </section>;
}
