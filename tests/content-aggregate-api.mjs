import { createHmac, randomUUID } from "node:crypto";
import { apiRequest as sendApiRequest, CookieJar, readSecurityTarget, requireStatus } from "./security-runner/safety.mjs";

const base = readSecurityTarget();
const writeCounts = new WeakMap();
async function apiRequest(target, path, options = {}) {
  const method = (options.method ?? "GET").toUpperCase();
  const url = new URL(path.replace(/^\//, ""), target.href.endsWith("/") ? target : new URL(`${target.href}/`));
  const rateLimitedWrite = ["POST", "PUT", "PATCH", "DELETE"].includes(method) &&
    (url.pathname.startsWith("/api/v1/content") || url.pathname.startsWith("/api/v1/admin/taxonomy/"));
  if (rateLimitedWrite && options.jar) {
    let count = writeCounts.get(options.jar) ?? 0;
    if (count >= 7) {
      // The API permits 8 writes per fixed one-minute window; waiting 61s
      // before another burst keeps this test below the unchanged production limit.
      await new Promise((resolve) => setTimeout(resolve, 61_000));
      count = 0;
    }
    writeCounts.set(options.jar, count + 1);
  }
  return sendApiRequest(target, path, options);
}
const attestation = await apiRequest(base, "health/test-environment");
requireStatus(attestation, [200], "Testing environment attestation");
if (attestation.body?.environment !== "Testing") throw new Error("Target is not Testing.");
const username = process.env.SECURITY_TEST_MFA_ADMIN_USERNAME;
const password = process.env.SECURITY_TEST_MFA_ADMIN_PASSWORD;
if (!username || !password) throw new Error("Disposable admin credentials required.");
function totp(secret) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"; let buffer = 0, bits = 0; const bytes = [];
  for (const c of secret.replace(/[=\s-]/g, "").toUpperCase()) { const n = alphabet.indexOf(c); if (n < 0) throw new Error("Invalid TOTP secret"); buffer = (buffer << 5) | n; bits += 5; if (bits >= 8) { bits -= 8; bytes.push((buffer >> bits) & 255); } }
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const hash = createHmac("sha1", Buffer.from(bytes)).update(msg).digest(); const offset = hash[19] & 15;
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(6, "0");
}
const jar = new CookieJar();
async function csrf() { const r = await apiRequest(base, "api/v1/auth/csrf", { jar }); requireStatus(r, [200], "csrf"); return r.body.token; }
async function post(path, token, json) { return apiRequest(base, path, { jar, method: "POST", headers: { "X-CSRF-TOKEN": token }, json }); }
let token = await csrf();
requireStatus(await post("api/v1/auth/login", token, { identifier: username, password }), [200], "admin login");
token = await csrf();
const setup = await post("api/v1/auth/2fa/setup", token, { currentPassword: password }); requireStatus(setup, [200], "MFA setup");
requireStatus(await post("api/v1/auth/2fa/enable", token, { code: totp(setup.body.sharedKey) }), [200], "MFA enable");
token = await csrf();
requireStatus(await post("api/v1/auth/login", token, { identifier: username, password }), [202], "MFA login challenge");
requireStatus(await post("api/v1/auth/login/2fa", token, { code: totp(setup.body.sharedKey), recoveryCode: false }), [200], "MFA login");
token = await csrf();
const slug = `aggregate-${randomUUID()}`; const data = { kind: "Article", locale: "en", slug, status: "Draft", title: "Test", body: "Test" };
const created = await post("api/v1/content", token, data); requireStatus(created, [201], "create");
const path = `api/v1/content/${created.body.id}/en`;
const before = await apiRequest(base, path, { jar }); requireStatus(before, [200], "read");
if (!before.body.sharedVersion) throw new Error("Missing aggregate token.");
const mismatch = await apiRequest(base, path, { jar, method: "PUT", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${created.body.version}"` }, json: { ...data, kind: "Project" } });
requireStatus(mismatch, [400], "mismatched kind"); if (mismatch.body?.error !== "content_kind_mismatch") throw new Error("Wrong error.");
const updated = await apiRequest(base, path, { jar, method: "PUT", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${created.body.version}"` }, json: { ...data, title: "Updated" } }); requireStatus(updated, [200], "update");
const after = await apiRequest(base, path, { jar }); requireStatus(after, [200], "read updated");
if (after.body.sharedVersion === before.body.sharedVersion) throw new Error("Aggregate token did not change.");
const stale = await apiRequest(base, path, { jar, method: "PUT", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${created.body.version}"` }, json: data }); requireStatus(stale, [409], "stale variant");
const missing = await apiRequest(base, path, { jar, method: "PUT", headers: { "X-CSRF-TOKEN": token }, json: data }); requireStatus(missing, [428], "missing version");
const sharedPath = `api/v1/content/${created.body.id}/shared`;
const other = await post("api/v1/content", token, { ...data, slug: `related-${randomUUID()}` }); requireStatus(other, [201], "related fixture");
const metadata = { categoryId: null, seriesId: null, seriesOrder: null, tagIds: [], relatedContentIds: [other.body.id] };
async function shared(version, body = metadata) { return apiRequest(base, sharedPath, { jar, method: "PUT", headers: { "X-CSRF-TOKEN": token, ...(version ? { "If-Match": `"${version}"` } : {}) }, json: body }); }
requireStatus(await shared(null), [428], "shared missing precondition");
requireStatus(await shared(randomUUID()), [409], "shared stale precondition");
const saved = await shared(after.body.sharedVersion); requireStatus(saved, [200], "shared update while unpublished");
const sharedRead = await apiRequest(base, path, { jar }); requireStatus(sharedRead, [200], "read shared assignments");
if (sharedRead.body.sharedVersion !== saved.body.sharedVersion || sharedRead.body.categoryId !== null || sharedRead.body.seriesId !== null || sharedRead.body.seriesOrder !== null || sharedRead.body.tagIds.length !== 0 || sharedRead.body.relatedContentIds.length !== 1 || sharedRead.body.relatedContentIds[0] !== other.body.id) throw new Error("Shared assignments were not returned correctly.");
const { categoryId: omittedCategory, ...missingCategory } = metadata;
void omittedCategory;
requireStatus(await shared(saved.body.sharedVersion, missingCategory), [400], "omitted nullable shared field");
const faData = { ...data, locale: "fa", slug: `fa-${randomUUID()}` };
const fa = await post(`api/v1/content/${created.body.id}/fa`, token, faData); requireStatus(fa, [201], "create Persian translation");
const faPath = `api/v1/content/${created.body.id}/fa`;
const faReview = await apiRequest(base, faPath, { jar, method: "PUT", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${fa.body.version}"` }, json: { ...faData, status: "Review" } }); requireStatus(faReview, [200], "review Persian");
const faPublished = await apiRequest(base, `${faPath}/publish`, { jar, method: "POST", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${faReview.body.version}"` }, json: {} }); requireStatus(faPublished, [200], "publish Persian");
const enNow = await apiRequest(base, path, { jar }); requireStatus(enNow, [200], "read English draft");
const blocked = await shared(enNow.body.sharedVersion, { ...metadata, relatedContentIds: [] }); requireStatus(blocked, [409], "published Persian blocks shared edits");
if (blocked.body?.error !== "published_variants_exist") throw new Error("Wrong published guard error.");
const enEdit = await apiRequest(base, path, { jar, method: "PUT", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${enNow.body.version}"` }, json: { ...data, title: "Independent edit" } }); requireStatus(enEdit, [200], "English draft edit while Persian published");
const faUnpublish = await apiRequest(base, `${faPath}/unpublish`, { jar, method: "POST", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${faPublished.body.version}"` }, json: {} }); requireStatus(faUnpublish, [200], "explicit Persian unpublish");
const ready = await apiRequest(base, path, { jar }); requireStatus(ready, [200], "read aggregate after unpublish");
requireStatus(await shared(ready.body.sharedVersion, { ...metadata, relatedContentIds: [] }), [200], "shared update after unpublish");
const faAfter = await apiRequest(base, faPath, { jar }); requireStatus(faAfter, [200], "read Persian after shared change");
if (faAfter.body.status !== "Draft") throw new Error("Shared update did not invalidate prior review.");
const anonymous = new CookieJar(); const anonymousCsrf = await apiRequest(base, "api/v1/auth/csrf", { jar: anonymous }); requireStatus(anonymousCsrf, [200], "anonymous CSRF");
const denied = await apiRequest(base, sharedPath, { jar: anonymous, method: "PUT", headers: { "X-CSRF-TOKEN": anonymousCsrf.body.token, "If-Match": `"${ready.body.sharedVersion}"` }, json: metadata }); requireStatus(denied, [401, 403], "anonymous shared mutation");
const reader = new CookieJar(); const readerCsrf = await apiRequest(base, "api/v1/auth/csrf", { jar: reader }); requireStatus(readerCsrf, [200], "reader CSRF");
if (!process.env.FULLSTACK_TEST_USERNAME || !process.env.FULLSTACK_TEST_PASSWORD) throw new Error("Disposable reader credentials required.");
const readerLogin = await apiRequest(base, "api/v1/auth/login", { jar: reader, method: "POST", headers: { "X-CSRF-TOKEN": readerCsrf.body.token }, json: { identifier: process.env.FULLSTACK_TEST_USERNAME, password: process.env.FULLSTACK_TEST_PASSWORD } }); requireStatus(readerLogin, [200], "reader login");
const readerToken = await apiRequest(base, "api/v1/auth/csrf", { jar: reader }); requireStatus(readerToken, [200], "reader session CSRF");
const readerDenied = await apiRequest(base, sharedPath, { jar: reader, method: "PUT", headers: { "X-CSRF-TOKEN": readerToken.body.token, "If-Match": `"${ready.body.sharedVersion}"` }, json: metadata }); requireStatus(readerDenied, [403], "reader shared mutation");
const taxonomyCollection = (path) => `api/v1/admin/taxonomy/${path}`;
const taxonomyPath = (path, id) => `${taxonomyCollection(path)}/${id}`;
const taxonomyRequest = (path, id, options = {}) => apiRequest(base, id ? taxonomyPath(path, id) : taxonomyCollection(path), { jar, ...options });
const adminHeaders = (version = undefined) => ({
  "X-CSRF-TOKEN": token,
  ...(version ? { "If-Match": `"${version}"` } : {})
});
const sortedNames = (names) => [...names].sort((a, b) => a.locale.localeCompare(b.locale));

const anonymousTaxonomy = new CookieJar();
requireStatus(await apiRequest(base, taxonomyCollection("categories"), { jar: anonymousTaxonomy }), [401], "anonymous taxonomy read");
const anonymousTaxCsrf = await apiRequest(base, "api/v1/auth/csrf", { jar: anonymousTaxonomy });
requireStatus(anonymousTaxCsrf, [200], "anonymous taxonomy CSRF");
requireStatus(await apiRequest(base, taxonomyCollection("categories"), {
  jar: anonymousTaxonomy, method: "POST", headers: { "X-CSRF-TOKEN": anonymousTaxCsrf.body.token },
  json: { version: randomUUID(), names: [{ locale: "en", name: "anonymous" }] }
}), [401, 403], "anonymous taxonomy mutation");
requireStatus(await taxonomyRequest("categories", null, {
  method: "POST", json: { version: randomUUID(), names: [{ locale: "en", name: "missing csrf" }] }
}), [400], "taxonomy mutation missing CSRF");
requireStatus(await apiRequest(base, taxonomyCollection("categories"), {
  jar: reader, method: "POST", headers: { "X-CSRF-TOKEN": readerToken.body.token },
  json: { version: randomUUID(), names: [{ locale: "en", name: "reader denied" }] }
}), [403], "reader taxonomy mutation");

async function taxonomyCrud(path, maxNameLength) {
  const sharedName = `Cross-locale-${randomUUID()}`;
  const names = [{ locale: "en", name: sharedName }, { locale: "fa", name: sharedName }];
  const createdTax = await post(taxonomyCollection(path), token, { version: randomUUID(), names });
  requireStatus(createdTax, [201], `${path} create`);
  const location = createdTax.headers.get("location");
  if (!location || new URL(location, base).pathname !== `/${taxonomyPath(path, createdTax.body.id)}`)
    throw new Error(`${path} create returned an invalid Location header: ${location}`);

  const initial = await taxonomyRequest(path, createdTax.body.id); requireStatus(initial, [200], `${path} detail`);
  if (initial.body.names.length !== 2 || !initial.body.version || initial.body.names[0].name !== initial.body.names[1].name)
    throw new Error(`${path} cross-locale identical names or localization/version read failed`);
  const listed = await apiRequest(base, `${taxonomyCollection(path)}?page=1&pageSize=100`, { jar });
  requireStatus(listed, [200], `${path} list`);
  requireStatus(await apiRequest(base, `${taxonomyCollection(path)}?page=2147483647&pageSize=100`, { jar }), [400], `${path} overflow-safe pagination`);

  const invalid = await taxonomyRequest(path, createdTax.body.id, {
    method: "PUT", headers: adminHeaders(initial.body.version),
    json: { version: initial.body.version, names: [{ locale: "xx", name: "bad" }] }
  }); requireStatus(invalid, [400], `${path} invalid locale`);
  const duplicateLocale = await taxonomyRequest(path, createdTax.body.id, {
    method: "PUT", headers: adminHeaders(initial.body.version),
    json: { version: initial.body.version, names: [{ locale: "en", name: "one" }, { locale: "en", name: "two" }] }
  }); requireStatus(duplicateLocale, [400], `${path} duplicate locale`);
  const missing = await taxonomyRequest(path, createdTax.body.id, {
    method: "PUT", headers: { "X-CSRF-TOKEN": token }, json: { version: initial.body.version, names }
  }); requireStatus(missing, [428], `${path} missing version`);
  const tooLong = await post(taxonomyCollection(path), token, {
    version: randomUUID(), names: [{ locale: "en", name: "x".repeat(maxNameLength + 1) }]
  }); requireStatus(tooLong, [400], `${path} entity-specific name length`);

  const replacementNames = [
    { locale: "en", name: `Updated-${randomUUID()}` },
    { locale: "tr", name: `Yeni-${randomUUID()}` }
  ];
  const updated = await taxonomyRequest(path, createdTax.body.id, {
    method: "PUT", headers: adminHeaders(initial.body.version),
    json: { version: initial.body.version, names: replacementNames }
  }); requireStatus(updated, [200], `${path} update`);
  if (updated.body.version === initial.body.version) throw new Error(`${path} taxonomy version did not change`);
  const current = await taxonomyRequest(path, createdTax.body.id); requireStatus(current, [200], `${path} reread`);
  if (JSON.stringify(sortedNames(current.body.names)) !== JSON.stringify(sortedNames(replacementNames)))
    throw new Error(`${path} update did not update retained, insert new, and delete omitted translations`);
  const stale = await taxonomyRequest(path, createdTax.body.id, {
    method: "DELETE", headers: adminHeaders(initial.body.version)
  }); requireStatus(stale, [409], `${path} stale delete`);
  return { id: createdTax.body.id, version: current.body.version, names: current.body.names };
}

const category = await taxonomyCrud("categories", 120);
const tag = await taxonomyCrud("tags", 120);
const series = await taxonomyCrud("series", 240);

async function verifyAtomicNameConflict(path, source, maxNameLength) {
  const seedNames = [{ locale: "en", name: `Rollback-target-${randomUUID()}` }, { locale: "fa", name: `Rollback-fa-${randomUUID()}` }];
  const created = await post(taxonomyCollection(path), token, { version: randomUUID(), names: seedNames });
  requireStatus(created, [201], `${path} rollback target create`);
  const before = await taxonomyRequest(path, created.body.id); requireStatus(before, [200], `${path} rollback target read`);
  const conflictingName = source.names.find(name => name.locale === "en").name;
  const attempted = [
    { locale: "en", name: conflictingName },
    { locale: "fa", name: `Would-have-changed-${randomUUID()}` }
  ];
  const rejected = await taxonomyRequest(path, created.body.id, {
    method: "PUT", headers: adminHeaders(before.body.version),
    json: { version: before.body.version, names: attempted }
  });
  requireStatus(rejected, [409], `${path} known unique violation`);
  if (rejected.body?.error !== "duplicate_name") throw new Error(`${path} unique violation returned an incorrect error`);
  const after = await taxonomyRequest(path, created.body.id); requireStatus(after, [200], `${path} rollback reread`);
  if (after.body.version !== before.body.version || JSON.stringify(sortedNames(after.body.names)) !== JSON.stringify(sortedNames(before.body.names)))
    throw new Error(`${path} failed update was not rolled back atomically`);
  const removed = await taxonomyRequest(path, created.body.id, { method: "DELETE", headers: adminHeaders(after.body.version) });
  requireStatus(removed, [204], `${path} rollback target cleanup`);
}
await verifyAtomicNameConflict("categories", category, 120);
await verifyAtomicNameConflict("tags", tag, 120);

const articleData = { kind: "Article", locale: "en", slug: `taxonomy-guard-${randomUUID()}`, status: "Draft", title: "Taxonomy guard", body: "Fixture" };
const article = await post("api/v1/content", token, articleData); requireStatus(article, [201], "taxonomy guard content create");
const articlePath = `api/v1/content/${article.body.id}/en`;
let articleRead = await apiRequest(base, articlePath, { jar }); requireStatus(articleRead, [200], "taxonomy guard content read");
const assigned = await apiRequest(base, `api/v1/content/${article.body.id}/shared`, {
  jar, method: "PUT", headers: adminHeaders(articleRead.body.sharedVersion),
  json: { categoryId: category.id, seriesId: series.id, seriesOrder: 1, tagIds: [tag.id], relatedContentIds: [] }
}); requireStatus(assigned, [200], "taxonomy assignments fixture");
articleRead = await apiRequest(base, articlePath, { jar }); requireStatus(articleRead, [200], "taxonomy assignment reread");
for (const [path, taxonomy] of [["categories", category], ["tags", tag], ["series", series]]) {
  const blockedDelete = await taxonomyRequest(path, taxonomy.id, { method: "DELETE", headers: adminHeaders(taxonomy.version) });
  requireStatus(blockedDelete, [409], `${path} referenced deletion`);
  if (blockedDelete.body?.error !== "taxonomy_referenced") throw new Error(`${path} referenced delete returned the wrong guard`);
}

const review = await apiRequest(base, articlePath, {
  jar, method: "PUT", headers: adminHeaders(articleRead.body.version), json: { ...articleData, status: "Review" }
}); requireStatus(review, [200], "taxonomy invalidation review fixture");
const revisionsBefore = await apiRequest(base, `api/v1/content/${article.body.id}/en/revisions`, { jar });
requireStatus(revisionsBefore, [200], "revision list before taxonomy update");
const categoryBefore = await taxonomyRequest("categories", category.id); requireStatus(categoryBefore, [200], "category pre-update snapshot");
const categoryReplacement = categoryBefore.body.names.map(name => name.locale === "en"
  ? { ...name, name: `Snapshot-${randomUUID()}` } : name);
const concurrentReads = Array.from({ length: 12 }, () => apiRequest(base, taxonomyPath("categories", category.id), { jar }));
const categoryUpdate = taxonomyRequest("categories", category.id, {
  method: "PUT", headers: adminHeaders(categoryBefore.body.version),
  json: { version: categoryBefore.body.version, names: categoryReplacement }
});
const [categoryUpdated, ...readSnapshots] = await Promise.all([categoryUpdate, ...concurrentReads]);
requireStatus(categoryUpdated, [200], "reviewed taxonomy update");
if (categoryUpdated.body.version === categoryBefore.body.version) throw new Error("Category update did not advance its version");
const oldNames = JSON.stringify(sortedNames(categoryBefore.body.names));
const newNames = JSON.stringify(sortedNames(categoryReplacement));
for (const snapshot of readSnapshots) {
  requireStatus(snapshot, [200], "concurrent taxonomy snapshot read");
  const serialized = JSON.stringify(sortedNames(snapshot.body.names));
  if (!(snapshot.body.version === categoryBefore.body.version && serialized === oldNames) &&
      !(snapshot.body.version === categoryUpdated.body.version && serialized === newNames))
    throw new Error("Taxonomy detail returned a mixed version/translation snapshot");
}
const invalidated = await apiRequest(base, articlePath, { jar }); requireStatus(invalidated, [200], "review invalidation verification");
const revisionsAfter = await apiRequest(base, `api/v1/content/${article.body.id}/en/revisions`, { jar });
requireStatus(revisionsAfter, [200], "revision list after taxonomy update");
if (invalidated.body.status !== "Draft" || invalidated.body.version === review.body.version ||
    invalidated.body.sharedVersion === articleRead.body.sharedVersion || revisionsAfter.body.length !== revisionsBefore.body.length + 1)
  throw new Error("Taxonomy update failed to invalidate Review or bump locale, aggregate, and revision state");

for (const [path, taxonomy] of [["tags", tag], ["series", series]]) {
  const beforeContent = await apiRequest(base, articlePath, { jar }); requireStatus(beforeContent, [200], `${path} review invalidation content read`);
  const enteredReview = await apiRequest(base, articlePath, {
    jar, method: "PUT", headers: adminHeaders(beforeContent.body.version), json: { ...articleData, status: "Review" }
  }); requireStatus(enteredReview, [200], `${path} review invalidation fixture`);
  const beforeRevisionList = await apiRequest(base, `api/v1/content/${article.body.id}/en/revisions`, { jar });
  requireStatus(beforeRevisionList, [200], `${path} revision list before update`);
  const taxBefore = await taxonomyRequest(path, taxonomy.id); requireStatus(taxBefore, [200], `${path} before review invalidation`);
  const names = taxBefore.body.names.map(name => name.locale === "en" ? { ...name, name: `${path}-review-${randomUUID()}` } : name);
  const taxUpdate = await taxonomyRequest(path, taxonomy.id, {
    method: "PUT", headers: adminHeaders(taxBefore.body.version), json: { version: taxBefore.body.version, names }
  }); requireStatus(taxUpdate, [200], `${path} review invalidation update`);
  const afterContent = await apiRequest(base, articlePath, { jar }); requireStatus(afterContent, [200], `${path} after review invalidation`);
  const afterRevisionList = await apiRequest(base, `api/v1/content/${article.body.id}/en/revisions`, { jar });
  requireStatus(afterRevisionList, [200], `${path} revision list after update`);
  if (afterContent.body.status !== "Draft" || afterContent.body.version === enteredReview.body.version ||
      afterContent.body.sharedVersion === beforeContent.body.sharedVersion || afterRevisionList.body.length !== beforeRevisionList.body.length + 1)
    throw new Error(`${path} update failed to invalidate Review or bump locale, aggregate, and revision state`);
}

const beforePublish = await apiRequest(base, articlePath, { jar }); requireStatus(beforePublish, [200], "publication guard content read");
const reviewAgain = await apiRequest(base, articlePath, {
  jar, method: "PUT", headers: adminHeaders(beforePublish.body.version), json: { ...articleData, status: "Review" }
}); requireStatus(reviewAgain, [200], "published taxonomy guard review fixture");
const published = await apiRequest(base, `api/v1/content/${article.body.id}/en/publish`, {
  jar, method: "POST", headers: adminHeaders(reviewAgain.body.version), json: {}
}); requireStatus(published, [200], "published taxonomy guard fixture");
for (const [path, taxonomy] of [["categories", category], ["tags", tag], ["series", series]]) {
  const taxBefore = await taxonomyRequest(path, taxonomy.id); requireStatus(taxBefore, [200], `${path} before published guard`);
  const protectedUpdate = await taxonomyRequest(path, taxonomy.id, {
    method: "PUT", headers: adminHeaders(taxBefore.body.version),
    json: { version: taxBefore.body.version, names: [{ locale: "en", name: `Protected-${randomUUID()}` }] }
  }); requireStatus(protectedUpdate, [409], `${path} published content taxonomy guard`);
  if (protectedUpdate.body?.error !== "published_content_exists") throw new Error(`${path} published guard returned the wrong error`);
  const taxAfter = await taxonomyRequest(path, taxonomy.id); requireStatus(taxAfter, [200], `${path} after published guard`);
  if (taxAfter.body.version !== taxBefore.body.version) throw new Error(`${path} published guard changed taxonomy version`);
}

const raceData = { kind: "Article", locale: "en", slug: `publication-assignment-race-${randomUUID()}`, status: "Draft", title: "Race fixture", body: "Fixture" };
const raceItem = await post("api/v1/content", token, raceData); requireStatus(raceItem, [201], "publication assignment race create");
const racePath = `api/v1/content/${raceItem.body.id}/en`;
const raceRead = await apiRequest(base, racePath, { jar }); requireStatus(raceRead, [200], "publication assignment race read");
const raceReview = await apiRequest(base, racePath, {
  jar, method: "PUT", headers: adminHeaders(raceRead.body.version), json: { ...raceData, status: "Review" }
}); requireStatus(raceReview, [200], "publication assignment race review");
const raceAggregate = await apiRequest(base, racePath, { jar }); requireStatus(raceAggregate, [200], "publication assignment race aggregate");
const concurrentPublication = apiRequest(base, `${racePath}/publish`, {
  jar, method: "POST", headers: adminHeaders(raceReview.body.version), json: {}
});
const concurrentAssignment = apiRequest(base, `api/v1/content/${raceItem.body.id}/shared`, {
  jar, method: "PUT", headers: adminHeaders(raceAggregate.body.sharedVersion),
  json: { categoryId: category.id, seriesId: null, seriesOrder: null, tagIds: [tag.id], relatedContentIds: [] }
});
const [publicationResult, assignmentResult] = await Promise.all([concurrentPublication, concurrentAssignment]);
requireStatus(publicationResult, [200, 409], "concurrent publication result");
requireStatus(assignmentResult, [200, 409], "concurrent assignment result");
if ((publicationResult.status === 200) === (assignmentResult.status === 200))
  throw new Error("Concurrent publication and assignment did not serialize to exactly one winner");
const raceAfter = await apiRequest(base, racePath, { jar }); requireStatus(raceAfter, [200], "race result reread");
if (publicationResult.status === 200 && (raceAfter.body.status !== "Published" || raceAfter.body.categoryId !== null || raceAfter.body.tagIds.length !== 0))
  throw new Error("Assignment left partial state after publication won");
if (assignmentResult.status === 200 && (raceAfter.body.status !== "Draft" || raceAfter.body.categoryId !== category.id || !raceAfter.body.tagIds.includes(tag.id)))
  throw new Error("Publication left partial state after assignment invalidated Review");

for (const path of ["categories", "tags", "series"]) {
  const removable = await post(taxonomyCollection(path), token, {
    version: randomUUID(), names: [{ locale: "en", name: `Removable-${randomUUID()}` }]
  }); requireStatus(removable, [201], `${path} unreferenced delete fixture`);
  const detail = await taxonomyRequest(path, removable.body.id); requireStatus(detail, [200], `${path} delete fixture detail`);
  requireStatus(await taxonomyRequest(path, removable.body.id, { method: "DELETE", headers: adminHeaders(detail.body.version) }), [204], `${path} unreferenced delete`);
}

console.log("PASS: real API MFA/CSRF, taxonomy authorization, pagination, locations, locale/name limits and translation replacement for categories/tags/series.");
console.log("PASS: taxonomy versions/snapshots, published guard, referenced deletion, Review invalidation, concurrent publication/assignment, and DB-conflict rollback.");
