import { createHmac, randomUUID } from "node:crypto";
import { apiRequest, CookieJar, readSecurityTarget, requireStatus } from "./security-runner/safety.mjs";

const base = readSecurityTarget();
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
// Let the existing production-equivalent write window expire before the next journey.
await new Promise((resolve) => setTimeout(resolve, 61_000));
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
async function taxonomyCrud(path) {
  const names = [{ locale: "en", name: `Test ${randomUUID()}` }, { locale: "fa", name: `آزمایش ${randomUUID()}` }];
  const createdTax = await post(`api/v1/admin/taxonomy/${path}`, token, { version: randomUUID(), names }); requireStatus(createdTax, [201], `${path} create`);
  let tax = await apiRequest(base, `api/v1/admin/taxonomy/${path}/${createdTax.body.id}`, { jar }); requireStatus(tax, [200], `${path} detail`);
  if (tax.body.names.length !== 2 || !tax.body.version) throw new Error(`${path} localization missing`);
  const updatePath = `api/v1/admin/taxonomy/${path}/${createdTax.body.id}`;
  const invalid = await apiRequest(base, updatePath, { jar, method: "PUT", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${tax.body.version}"` }, json: { version: tax.body.version, names: [{ locale: "xx", name: "bad" }] } }); requireStatus(invalid, [400], `${path} invalid locale`);
  const missing = await apiRequest(base, updatePath, { jar, method: "PUT", headers: { "X-CSRF-TOKEN": token }, json: { version: tax.body.version, names } }); requireStatus(missing, [428], `${path} missing version`);
  const update = await apiRequest(base, updatePath, { jar, method: "PUT", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${tax.body.version}"` }, json: { version: tax.body.version, names: [{ locale: "en", name: `Updated ${randomUUID()}` }] } }); requireStatus(update, [200], `${path} update`);
  const stale = await apiRequest(base, updatePath, { jar, method: "DELETE", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${tax.body.version}"` } }); requireStatus(stale, [409], `${path} stale delete`);
  await new Promise(resolve => setTimeout(resolve, 61_000));
  const current = await apiRequest(base, updatePath, { jar }); requireStatus(current, [200], `${path} reread`);
  const deleted = await apiRequest(base, updatePath, { jar, method: "DELETE", headers: { "X-CSRF-TOKEN": token, "If-Match": `"${current.body.version}"` } }); requireStatus(deleted, [204], `${path} delete`);
}
await taxonomyCrud("categories"); await taxonomyCrud("tags"); await taxonomyCrud("series");
console.log("PASS: real API MFA, immutable kind, aggregate token, stale and missing localized versions.");
console.log("PASS: shared metadata publication isolation, invalidated review and unauthorized denial.");
