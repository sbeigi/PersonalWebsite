import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { apiRequest, requireStatus } from "./security-runner/safety.mjs";

export async function runCmsAcceptance({ base, jar, token, pace, write, read, options, create }) {
  const marker = `cms-${randomUUID()}`;
  const bffOrigin = process.env.F1_TEST_WEB_BASE_URL;
  const web = bffOrigin ? new URL(bffOrigin) : null;
  if (web && (web.protocol !== "http:" || web.hostname !== "127.0.0.1" || !web.port || web.username || web.password
      || web.pathname !== "/" || web.search || web.hash)) throw new Error("F1 SSR checks require an explicit disposable loopback web origin.");
  if (!web) console.log("NOT RUN: F1 SSR and BFF checks need F1_TEST_WEB_BASE_URL.");
  const getPublic = (kind, locale, slug) => apiRequest(base, `api/v1/public/${kind}/${locale}/${slug}`);
  const ssr = (url) => apiRequest(web, url, { timeoutMs: 12000 });
  const testPage = async (url, expected) => {
    if (!web) return;
    const response = await ssr(url);
    requireStatus(response, [200], url);
    for (const fragment of expected) assert.ok(response.body.includes(fragment), `SSR missing ${fragment} at ${url}`);
  };
  const make = async (kind, slug, title) => {
    const data = { kind, locale: "en", slug, title, status: "Draft", body: `${marker} body` };
    const response = await create("api/v1/content", data);
    requireStatus(response, [201], "create " + slug);
    const id = response.body.id;
    return { data, id, path: `api/v1/content/${id}/en` };
  };
  const review = async (entry) => {
    const row = await read(entry.path);
    const result = await write(entry.path, options("PUT", row.version, { ...entry.data, status: "Review" }));
    requireStatus(result, [200], "review " + entry.data.slug);
    return result.body.version;
  };
  const publish = async (entry, version) => {
    const result = await write(`${entry.path}/publish`, options("POST", version));
    requireStatus(result, [200], "publish " + entry.data.slug);
    return result.body.version;
  };
  const section = async (entry, values) => {
    const path = `${entry.path}/structured`;
    const before = await read(path);
    const result = await write(path, options("PUT", before.version, { home: null, about: null, project: null, resource: null, ...values }));
    requireStatus(result, [200], "update structured " + entry.data.slug);
    return read(path);
  };
  const upload = async (name, image, visibility, variantId) => {
    const form = new FormData();
    const contents = image
      ? Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWH8AAAAASUVORK5CYII=", "base64")
      : "%PDF-1.4\n%%EOF\n";
    form.set("file", new Blob([contents], { type: image ? "image/png" : "application/pdf" }), image ? "sample.png" : "sample.pdf");
    form.set("title", name); form.set("license", "Test fixture"); form.set("altText", "Fixture picture");
    form.set("visibility", visibility);
    if (variantId) form.set("resourceVariantId", variantId);
    const [response] = await pace([() => fetch(new URL("api/v1/admin/media", base), {
      method: "POST", redirect: "manual", headers: { Cookie: jar.header(), "X-CSRF-TOKEN": token },
      body: form, signal: AbortSignal.timeout(10000),
    })]);
    requireStatus(response, [201], "upload " + name);
    return response.json();
  };

  const article = await make("Article", marker, `${marker} article`);
  const related = await make("Article", `${marker}-related`, `${marker} related article`);
  const cover = await upload(`${marker} cover`, true, "Public");
  const privateCover = await upload(`${marker} private`, true, "Draft");
  const setArticle = async (entry, coverId, name) => write(`${entry.path}/article`, options("PUT", (await read(entry.path)).version, {
    authorName: name, coverMediaId: coverId, references: [{ id: null, title: `${marker} reference`, url: "https://example.test/fixture", attribution: null }],
  }));
  requireStatus(await setArticle(article, privateCover.id, marker), [400], "private cover rejected");
  requireStatus(await setArticle(article, cover.id, marker), [200], "article metadata saved");
  const assignments = { categoryId: null, seriesId: null, seriesOrder: null, tagIds: [], relatedContentIds: [related.id] };
  requireStatus(await write(`api/v1/content/${article.id}/shared`, options("PUT", (await read(article.path)).sharedVersion, assignments)), [200], "set related content");
  for (const locale of ["fa", "tr"]) {
    const response = await write(`api/v1/content/${article.id}/${locale}`, options("POST", null, { ...article.data, locale }));
    requireStatus(response, [201], `create ${locale} translation`);
    requireStatus(await getPublic("Article", locale, marker), [404], `private ${locale} draft`);
  }
  requireStatus(await getPublic("Article", "en", marker), [404], "private English draft");
  const version = await review(article);
  requireStatus(await getPublic("Article", "en", marker), [404], "private English review");
  await publish(article, version);
  const published = await getPublic("Article", "en", marker);
  requireStatus(published, [200], "English publication");
  assert.equal(published.body.metadata.authorName, marker);
  assert.match(published.body.metadata.cover, new RegExp(cover.id));
  assert.deepEqual(published.body.metadata.related, []);
  requireStatus(await setArticle(article, cover.id, "Changed"), [409], "published localized article metadata is locked");
  for (const locale of ["fa", "tr"]) requireStatus(await getPublic("Article", locale, marker), [404], `unpublished ${locale}`);
  await testPage(`en/articles/${marker}`, [article.data.title, `${marker} reference`, cover.id]);
  await publish(related, await review(related));
  assert.equal((await getPublic("Article", "en", marker)).body.metadata.related[0].id, related.id);
  if (web) {
    await testPage("sitemap.xml", [`/en/articles/${marker}`]);
    await testPage("feed.xml", [`/en/articles/${marker}`]);
    const bffStatus = await apiRequest(web, `api/backend/content/${article.id}/en/article`, { jar, headers: { Origin: web.origin } });
    requireStatus(bffStatus, [200], "MFA session passes through BFF");
    requireStatus(await apiRequest(web, `api/backend/content/${article.id}/shared`, { jar }), [404], "BFF rejects unsupported methods");
  }
  const gone = await write(`${article.path}/unpublish`, options("POST", (await read(article.path)).version));
  requireStatus(gone, [200], "unpublish article");
  requireStatus(await getPublic("Article", "en", marker), [404], "article removed after unpublish");
  if (web) {
    requireStatus(await ssr(`en/articles/${marker}`), [404], "SSR article removed without rebuild");
    for (const url of ["sitemap.xml", "feed.xml"]) {
      const current = await ssr(url);
      requireStatus(current, [200], url);
      assert.ok(!current.body.includes(`/en/articles/${marker}<`), `Unpublished article remains in ${url}`);
    }
  }
  console.log("PASS: localized article metadata, cover validation, publication, related content, and unpublication.");
  if (web) console.log("PASS: article SSR, RSS, sitemap, and same-origin BFF authorization.");
  const archived = await write(`api/v1/admin/media/${cover.id}/archive`, options("POST"));
  requireStatus(archived, [204], "archive cover");
  for (const image of [cover, privateCover]) requireStatus(await apiRequest(base, `api/v1/public/media/${image.id}`), [404], "private/archived image download");

  const about = await make("Page", "about", `${marker} about`);
  const career = (role) => ({ id: null, role, organization: "Fixture organization", startDate: "2020-01-01", endDate: "2021-01-01", responsibilities: null });
  const aboutSeed = { career: [career(`${marker} role A`), career(`${marker} role B`)], skillGroups: [{ id: null, name: "Fixture skills", skills: [{ id: null, name: "Fixture skill" }] }],
    credentials: [{ id: null, title: "Fixture education", kind: "Education", startDate: null, endDate: null, description: null, organization: null }],
    links: [{ id: null, label: "Fixture professional link", url: "https://example.test/about" }] };
  const sectionA = await section(about, { about: aboutSeed });
  const firstRevision = (await read(`${about.path}/revisions`))[0];
  const savedA = sectionA.structured.about;
  const reversed = { ...savedA, career: [...savedA.career].reverse() };
  const sectionB = await section(about, { about: reversed });
  assert.deepEqual(sectionB.structured.about.career.map(x => x.id), reversed.career.map(x => x.id));
  const historyBefore = await read(`${about.path}/revisions`);
  const bad = { home: null, project: null, resource: null, about: {
    ...sectionB.structured.about, career: sectionB.structured.about.career.map(item => ({ ...item, role: "Must roll back" })),
    skillGroups: sectionB.structured.about.skillGroups.map(item => ({ ...item, skills: [{ id: randomUUID(), name: "Invalid child" }] })),
  } };
  requireStatus(await write(`${about.path}/structured`, options("PUT", sectionB.version, bad)), [400], "rejected staged structured mutation");
  assert.deepEqual(await read(`${about.path}/structured`), sectionB);
  assert.deepEqual(await read(`${about.path}/revisions`), historyBefore);
  const historyRoute = `${about.path}/revisions/${firstRevision.id}/restore`;
  requireStatus(await write(historyRoute, options("POST", sectionB.version)), [428], "restore needs shared precondition");
  const restore = (entry, revision, version, shared) => write(revision, {
    ...options("POST", version), headers: { ...options("POST", version).headers, "If-Match-Shared": `"${shared}"` },
  });
  requireStatus(await restore(about, historyRoute, sectionB.version, randomUUID()), [409], "stale shared restore");
  requireStatus(await restore(about, historyRoute, sectionB.version, sectionB.sharedVersion), [200], "restore structured snapshot");
  const restored = await read(`${about.path}/structured`);
  assert.deepEqual(restored.structured.about, savedA);
  assert.equal((await read(about.path)).status, "Draft");
  assert.equal((await read(`${about.path}/revisions`)).length, historyBefore.length + 1);
  await publish(about, await review(about));
  await testPage("en/about", [`${marker} role A`, "Fixture professional link", "Fixture skill"]);

  const home = await make("Page", "home", `${marker} home`);
  const homeData = { heroSubtitle: `${marker} hero subtitle`, profileIntroduction: `${marker} profile introduction`,
    contactLabel: `${marker} contact`, contactHref: "/en/contact", sections: [
      { kind: "Profile", visible: true, mediaId: null, imageAlt: null }, { kind: "Hero", visible: true, mediaId: null, imageAlt: null },
      { kind: "Contact", visible: true, mediaId: null, imageAlt: null }, { kind: "Resources", visible: false, mediaId: null, imageAlt: null },
    ] };
  await section(home, { home: homeData });
  await publish(home, await review(home));
  const liveHome = await getPublic("Page", "en", "home");
  assert.deepEqual(liveHome.body.structured.home.sections.map(x => x.kind), ["Profile", "Hero", "Contact"]);
  await testPage("en", [homeData.heroSubtitle, homeData.profileIntroduction, homeData.contactLabel]);
  if (web) {
    const html = (await ssr("en")).body;
    assert.ok(html.indexOf("home-profile-copy") < html.indexOf("home-hero-copy"), "homepage section order");
  }

  const project = await make("Project", `${marker}-project`, `${marker} project`);
  await section(project, { project: { context: `${marker} project context`, verifiedOutcomes: "Disposable fixture outcome" } });
  await publish(project, await review(project));
  await testPage(`en/projects/${project.data.slug}`, [`${marker} project context`, "Disposable fixture outcome"]);
  const resource = await make("Resource", `${marker}-resource`, `${marker} resource`);
  await section(resource, { resource: { format: "PDF", attribution: `${marker} attribution` } });
  const resourceId = (await read(resource.path)).variantId;
  const hiddenPdf = await upload("Older private file", false, "Draft", resourceId);
  await publish(resource, await review(resource));
  const visiblePdf = await upload("Published fixture file", false, "Public", resourceId);
  const publicResource = await getPublic("Resource", "en", resource.data.slug);
  requireStatus(publicResource, [200], "published resource");
  assert.equal(publicResource.body.structured.download.id, visiblePdf.id);
  assert.equal(publicResource.body.structured.download.license, "Test fixture");
  assert.ok(!JSON.stringify(publicResource.body).includes("storageKey"));
  requireStatus(await apiRequest(base, publicResource.body.structured.download.download), [200], "permitted file download");
  requireStatus(await apiRequest(base, `api/v1/public/resources/${resourceId}/downloads/${hiddenPdf.id}`), [404], "private resource download");
  await testPage(`en/resources/${resource.data.slug}`, [`${marker} attribution`, "Published fixture file"]);
  console.log("PASS: structured About, Home, Project and Resource, identity-preserving reorder, rollback, v1 restoration, and resource visibility.");

  const legacyId = process.env.F1_TEST_LEGACY_ID;
  const legacyRevision = process.env.F1_TEST_LEGACY_REVISION_ID;
  assert.ok(legacyId && legacyRevision, "Dedicated legacy fixture environment is required");
  const legacy = `api/v1/content/${legacyId}/en`;
  const legacyBefore = await read(legacy);
  requireStatus(await write(`${legacy}/revisions/${legacyRevision}/restore`, options("POST", legacyBefore.version)), [200], "legacy restore");
  const legacyAfter = await read(legacy);
  assert.equal(legacyAfter.title, "Legacy fixture title");
  assert.equal(legacyAfter.seoTitle, "Modern SEO must survive");
  assert.equal((await read(`${legacy}/article`)).metadata.authorName, "Fixture author");

  const query = "api/v1/public/Article/en?pageSize=1";
  const first = await apiRequest(base, `${query}&page=1`);
  const second = await apiRequest(base, `${query}&page=2`);
  requireStatus(first, [200], "first public page");
  requireStatus(second, [200], "second public page");
  assert.equal(first.body.hasMore, true);
  assert.notEqual(first.body.items[0].id, second.body.items[0].id);
  assert.deepEqual((await apiRequest(base, `${query}&page=1`)).body, first.body);
  const found = await read(`api/v1/content?status=Review&kind=Article&locale=en&search=${marker}`);
  assert.deepEqual(found.items.map(item => item.id), [article.id]);
  console.log("PASS: legacy restoration preserves omitted modern fields; bounded, deterministic pagination and admin filters.");
}
