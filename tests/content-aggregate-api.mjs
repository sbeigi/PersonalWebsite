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
console.log("PASS: real API MFA, immutable kind, aggregate token, stale and missing localized versions.");
