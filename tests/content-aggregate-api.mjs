import { runCmsAcceptance } from "./f1-cms-acceptance.mjs";
import { runAnalyticsAcceptance } from "./analytics-acceptance.mjs";
import { editorialWritePacer, isRateLimitedEditorialWrite } from "./editorial-write-pacer.mjs";
import assert from "node:assert/strict";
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
const pace = editorialWritePacer();
const mutate = async (path, options) => {
  if (!isRateLimitedEditorialWrite(path, options.method ?? "GET")) return apiRequest(base, path, { jar, ...options });
  const [response] = await pace([() => apiRequest(base, path, { jar, ...options })]);
  return response;
};
const write = async (path, options) => {
  return mutate(path, options);
};
const create = (path, json) => write(path, { method: "POST", headers: { "X-CSRF-TOKEN": token }, json });
const slug = `aggregate-${randomUUID()}`; const data = { kind: "Article", locale: "en", slug, status: "Draft", title: "Test", body: "Test" };
const created = await create("api/v1/content", data); requireStatus(created, [201], "create");
const path = `api/v1/content/${created.body.id}/en`;
const before = await apiRequest(base, path, { jar }); requireStatus(before, [200], "read");
if (!before.body.sharedVersion) throw new Error("Missing aggregate token.");
const mismatch = await write(path, { method: "PUT", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${created.body.version}"` }, json: { ...data, kind: "Project" } });
requireStatus(mismatch, [400], "mismatched kind"); if (mismatch.body?.error !== "content_kind_mismatch") throw new Error("Wrong error.");
const updated = await write(path, { method: "PUT", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${created.body.version}"` }, json: { ...data, title: "Updated" } }); requireStatus(updated, [200], "update");
const after = await apiRequest(base, path, { jar }); requireStatus(after, [200], "read updated");
if (after.body.sharedVersion === before.body.sharedVersion) throw new Error("Aggregate token did not change.");
const stale = await write(path, { method: "PUT", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${created.body.version}"` }, json: data }); requireStatus(stale, [409], "stale variant");
const missing = await write(path, { method: "PUT", headers: { "X-CSRF-TOKEN": token }, json: data }); requireStatus(missing, [428], "missing version");
const sharedPath = `api/v1/content/${created.body.id}/shared`;
const other = await create("api/v1/content", { ...data, slug: `related-${randomUUID()}` }); requireStatus(other, [201], "related fixture");
const metadata = { categoryId: null, seriesId: null, seriesOrder: null, tagIds: [], relatedContentIds: [other.body.id] };
async function shared(version, body = metadata) { return write(sharedPath, { method: "PUT", headers: { "X-CSRF-TOKEN": token, ...(version ? { "If-Match": `"${version}"` } : {}) }, json: body }); }
requireStatus(await shared(null), [428], "shared missing precondition");
requireStatus(await shared(randomUUID()), [409], "shared stale precondition");
const saved = await shared(after.body.sharedVersion); requireStatus(saved, [200], "shared update while unpublished");
const sharedRead = await apiRequest(base, path, { jar }); requireStatus(sharedRead, [200], "read shared assignments");
if (sharedRead.body.sharedVersion !== saved.body.sharedVersion || sharedRead.body.categoryId !== null || sharedRead.body.seriesId !== null || sharedRead.body.seriesOrder !== null || sharedRead.body.tagIds.length !== 0 || sharedRead.body.relatedContentIds.length !== 1 || sharedRead.body.relatedContentIds[0] !== other.body.id) throw new Error("Shared assignments were not returned correctly.");
const { categoryId: omittedCategory, ...missingCategory } = metadata;
void omittedCategory;
requireStatus(await shared(saved.body.sharedVersion, missingCategory), [400], "omitted nullable shared field");
const faData = { ...data, locale: "fa", slug: `fa-${randomUUID()}` };
const fa = await mutate(`api/v1/content/${created.body.id}/fa`, { method: "POST", headers: { "X-CSRF-TOKEN": token }, json: faData }); requireStatus(fa, [201], "create Persian translation");
const faPath = `api/v1/content/${created.body.id}/fa`;
const faReview = await write(faPath, { method: "PUT", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${fa.body.version}"` }, json: { ...faData, status: "Review" } }); requireStatus(faReview, [200], "review Persian");
const faPublished = await mutate(`${faPath}/publish`, { method: "POST", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${faReview.body.version}"` }, json: {} }); requireStatus(faPublished, [200], "publish Persian");
const enNow = await apiRequest(base, path, { jar }); requireStatus(enNow, [200], "read English draft");
const blocked = await shared(enNow.body.sharedVersion, { ...metadata, relatedContentIds: [] }); requireStatus(blocked, [409], "published Persian blocks shared edits");
if (blocked.body?.error !== "published_variants_exist") throw new Error("Wrong published guard error.");
const enEdit = await write(path, { method: "PUT", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${enNow.body.version}"` }, json: { ...data, title: "Independent edit" } }); requireStatus(enEdit, [200], "English draft edit while Persian published");
const faUnpublish = await mutate(`${faPath}/unpublish`, { method: "POST", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${faPublished.body.version}"` }, json: {} }); requireStatus(faUnpublish, [200], "explicit Persian unpublish");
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
const taxonomyRoot = "api/v1/admin/taxonomy";
const allAssignments = { ...metadata, relatedContentIds: [] };
const taxonomy = [];
const read = async (target) => {
  const response = await apiRequest(base, target, { jar });
  requireStatus(response, [200], target);
  return response.body;
};
const options = (method, version, json) => ({
  method, headers: { "X-CSRF-TOKEN": token, ...(version ? { "If-Match": `"${version}"` } : {}) }, json,
});
await runCmsAcceptance({ base, jar, token, pace, write, read, options, create });
token = await csrf();
await runAnalyticsAcceptance({ base, jar, create });
async function createTaxonomy(segment) {
  const collection = `${taxonomyRoot}/${segment}`;
  const name = `.NET ${randomUUID()}`;
  const names = ["en", "fa", "tr"].map(locale => ({ locale, name }));
  const result = await create(collection, { names });
  requireStatus(result, [201], `${segment} create`);
  const target = `${collection}/${result.body.id}`;
  assert.equal(new URL(result.headers.get("location"), base).pathname, `/${target}`);
  const original = await read(target);
  assert.deepEqual(original.names, names);
  assert.equal(original.version, result.body.version);
  const duplicate = await create(collection, { names: [names[0]] });
  requireStatus(duplicate, [409], `${segment} same-locale uniqueness`);
  assert.equal(duplicate.body.error, "duplicate_name");
  requireStatus(await create(collection, { names: [names[0], { ...names[0], name: "Different" }] }), [400], `${segment} duplicate locale`);
  const invalid = await write(target, options("PUT", original.version, { names: [{ locale: "xx", name: "bad" }] }));
  requireStatus(invalid, [400], `${segment} invalid locale`);
  requireStatus(await write(target, options("PUT", null, { names })), [428], `${segment} missing version`);
  const tooFar = await apiRequest(base, `${collection}?page=2147483647&pageSize=100`, { jar });
  requireStatus(tooFar, [400], `${segment} overflow page`);
  const replacement = { names: [{ locale: "en", name: `Updated ${name}` }] };
  taxonomy.push({ collection, segment, id: result.body.id, target, original, replacement });
}
for (const segment of ["categories", "tags", "series"]) await createTaxonomy(segment);
allAssignments.categoryId = taxonomy[0].id;
allAssignments.tagIds = [taxonomy[1].id];
allAssignments.seriesId = taxonomy[2].id;
allAssignments.seriesOrder = 1;

requireStatus(await write(taxonomy[0].collection, { method: "POST", json: taxonomy[0].replacement }), [400], "taxonomy CSRF");
requireStatus(await apiRequest(base, taxonomy[0].collection, { method: "POST", jar: anonymous, headers: { "X-CSRF-TOKEN": anonymousCsrf.body.token }, json: taxonomy[0].replacement }), [401, 403], "anonymous taxonomy denial");
requireStatus(await apiRequest(base, taxonomy[0].collection, { method: "POST", jar: reader, headers: { "X-CSRF-TOKEN": readerToken.body.token }, json: taxonomy[0].replacement }), [403], "reader taxonomy denial");
requireStatus(await shared((await read(path)).sharedVersion, allAssignments), [200], "assign all three taxonomy types");
const review = () => read(path).then(row => write(path, options("PUT", row.version, { ...data, status: "Review" })));
const firstReview = await review();
requireStatus(firstReview, [200], "review before publishing");
const published = await write(`${path}/publish`, options("POST", firstReview.body.version));
requireStatus(published, [200], "publish taxonomy fixture");
const protectedContent = await read(path);
const protectedRevisions = await read(`${path}/revisions`);
for (const tax of taxonomy) {
  const update = await write(tax.target, options("PUT", tax.original.version, tax.replacement));
  requireStatus(update, [409], `${tax.segment} protects published content`);
  assert.equal(update.body.error, "published_content_exists");
  assert.deepEqual(await read(tax.target), tax.original);
  const deletion = await write(tax.target, options("DELETE", tax.original.version));
  requireStatus(deletion, [409], `${tax.segment} protects references`);
  assert.equal(deletion.body.error, "taxonomy_referenced");
  assert.deepEqual(await read(path), protectedContent, `${tax.segment} rejected operations changed content`);
  assert.deepEqual(await read(`${path}/revisions`), protectedRevisions, `${tax.segment} rejected operations wrote revisions`);
}
const unpublish = await write(`${path}/unpublish`, options("POST", published.body.version));
requireStatus(unpublish, [200], "unpublish taxonomy fixture");

for (const [index, tax] of taxonomy.entries()) {
  if (index !== 0) requireStatus(await review(), [200], "return to review");
  const prior = await read(path);
  const revisionsBefore = await read(`${path}/revisions`);
  const update = await write(tax.target, options("PUT", tax.original.version, tax.replacement));
  requireStatus(update, [200], `${tax.segment} update`);
  const current = await read(tax.target);
  assert.deepEqual(current.names, tax.replacement.names);
  assert.notEqual(current.version, tax.original.version);
  const revised = await read(path);
  assert.notEqual(revised.sharedVersion, prior.sharedVersion);
  assert.notEqual(revised.version, prior.version);
  assert.equal(revised.status, "Draft");
  const revisionsAfter = await read(`${path}/revisions`);
  assert.equal(revisionsAfter.length, revisionsBefore.length + 1);
  assert.equal(revisionsAfter[0].version, revised.version);
  requireStatus(await write(tax.target, options("DELETE", tax.original.version)), [409], `${tax.segment} stale delete`);
  requireStatus(await write(tax.target, options("DELETE", null)), [428], `${tax.segment} missing delete version`);
  tax.current = current;
}
// Two in-flight operations hit the actual handlers; either lock order is valid.
const raceCategory = taxonomy[0];
const reviewForRace = await review();
requireStatus(reviewForRace, [200], "review before publication race");
const [rename, racedPublish] = await pace([
  () => apiRequest(base, raceCategory.target, { jar, ...options("PUT", raceCategory.current.version,
    { names: [{ locale: "en", name: `Race ${randomUUID()}` }] }) }),
  () => apiRequest(base, `${path}/publish`, { jar, ...options("POST", reviewForRace.body.version) }),
]);
assert.deepEqual([rename.status, racedPublish.status].sort(), [200, 409]);
if (racedPublish.status === 200) {
  assert.deepEqual(await read(raceCategory.target), raceCategory.current);
  requireStatus(await write(`${path}/unpublish`, options("POST", racedPublish.body.version)), [200], "cleanup publication race");
} else {
  assert.equal((await read(path)).status, "Draft");
  assert.notEqual((await read(path)).version, reviewForRace.body.version);
  raceCategory.current = await read(raceCategory.target);
}
requireStatus(await shared((await read(path)).sharedVersion, { ...allAssignments, categoryId: null, tagIds: [], seriesId: null, seriesOrder: null }), [200], "remove taxonomy assignments");
const raceTag = taxonomy[1];
const assignmentVersion = (await read(path)).sharedVersion;
const [deletion, assignment] = await pace([
  () => apiRequest(base, raceTag.target, { jar, ...options("DELETE", raceTag.current.version) }),
  () => apiRequest(base, sharedPath, { jar, ...options("PUT", assignmentVersion, { ...metadata, relatedContentIds: [], tagIds: [raceTag.id] }) }),
]);
if (deletion.status === 204) {
  requireStatus(assignment, [400], "cannot assign deleted tag");
  assert.deepEqual((await read(path)).tagIds, []);
  assert.equal((await read(path)).sharedVersion, assignmentVersion);
} else {
  requireStatus(assignment, [200], "race assigned tag");
  requireStatus(deletion, [409], "race referenced tag protected");
  assert.deepEqual((await read(path)).tagIds, [raceTag.id]);
  requireStatus(await shared(assignment.body.sharedVersion, { ...metadata, relatedContentIds: [] }), [200], "cleanup race assignment");
}
for (const tax of taxonomy) {
  if (tax === raceTag && deletion.status === 204) continue;
  requireStatus(await write(tax.target, options("DELETE", tax.current.version)), [204], `${tax.segment} delete`);
  requireStatus(await apiRequest(base, tax.target, { jar }), [404], `${tax.segment} deleted`);
}
console.log("PASS: real API MFA, immutable kind, aggregate token, stale and missing localized versions.");
console.log("PASS: shared metadata publication isolation, invalidated review and unauthorized denial.");
console.log("PASS: all taxonomy CRUD, localized uniqueness, publication and reference guards, review invalidation, version/revision changes, authorization, CSRF, and concurrent publication/assignment.");
