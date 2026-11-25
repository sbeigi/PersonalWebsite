import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { auditUrls, validateLoopbackUrl } from './cdp-audit.mjs';

test('CDP audit accepts only explicit-port loopback HTTP(S) URLs', () => {
  assert.equal(validateLoopbackUrl('http://127.0.0.1:1234/fa').pathname, '/fa');
  assert.equal(validateLoopbackUrl('http://localhost:1234/en').hostname, 'localhost');
  assert.throws(() => validateLoopbackUrl('https://example.com:443/'), /loopback/);
  assert.throws(() => validateLoopbackUrl('http://127.0.0.1/'), /explicit-port/);
  assert.throws(() => validateLoopbackUrl('http://user:pass@localhost:1234/'), /loopback/);
});

test('headless CDP captures responsive measurements, keyboard focus, console errors, and screenshots from a local fixture', async (t) => {
  const html = (rtl, emitError) => `<!doctype html><html lang="${rtl ? 'fa' : 'en'}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>Local E2 fixture</title><style>body{margin:0;font:16px sans-serif}main{padding:20px}a:focus,button:focus{outline:3px solid #005fcc;outline-offset:2px}.wide{${rtl ? 'width:640px' : 'max-width:640px'};height:40px;background:#ddd}</style>${emitError ? '<script>console.error("intentional fixture console error")</script><img src="https://example.invalid/no-network.png">' : ''}</head><body><main><a href="#fixture">Fixture link</a><button id="focus-target">Visible focus</button><div class="wide" id="width-probe"></div></main></body></html>`;
  const server = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(html(req.url.startsWith('/rtl'), req.url.startsWith('/error')));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const address = server.address();
  const outDir = await mkdtemp(path.join(tmpdir(), 'personalwebsite-e2-fixture-'));
  t.after(() => rm(outDir, { recursive: true, force: true }));
  const { report } = await auditUrls({
    urls: [`http://127.0.0.1:${address.port}/rtl`, `http://127.0.0.1:${address.port}/ltr`, `http://127.0.0.1:${address.port}/error`],
    widths: [320, 390],
    outDir,
    keyboardTabs: 3,
  });
  assert.equal(report.results.length, 6);
  const rtl = report.results.filter((item) => item.url.endsWith('/rtl'));
  const ltr = report.results.filter((item) => item.url.endsWith('/ltr'));
  const errorPages = report.results.filter((item) => item.url.endsWith('/error'));
  assert.ok(rtl.every((item) => item.direction === 'rtl' && item.horizontalOverflow));
  assert.ok(ltr.every((item) => item.direction === 'ltr' && !item.horizontalOverflow));
  assert.ok(report.results.every((item) => item.screenshot && item.keyboardTabs.length === 3));
  assert.ok(report.results.every((item) => item.consoleErrors.length <= 2));
  assert.ok(rtl.concat(ltr).every((item) => item.consoleErrors.length === 0));
  assert.ok(errorPages.every((item) => item.consoleErrors.some((entry) => entry.text.includes('intentional fixture console error'))));
  assert.ok(errorPages.every((item) => item.blockedExternalRequests.some((url) => url.startsWith('https://example.invalid/'))));
  assert.ok(report.results.every((item) => item.keyboardTabs.some((focus) => focus.visible && focus.hasFocusStyle)));
});
