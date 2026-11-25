import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const DEFAULT_WIDTHS = [320, 390, 768, 1024, 1440];
const DEFAULT_CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

export function validateLoopbackUrl(input) {
  let url;
  try { url = new URL(input); } catch { throw new Error(`Invalid URL: ${input}`); }
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  const loopback = host === 'localhost' || host === '127.0.0.1' || host === '::1';
  if (!loopback || !['http:', 'https:'].includes(url.protocol) || !url.port || url.username || url.password)
    throw new Error(`Only explicit-port HTTP(S) loopback URLs are allowed: ${input}`);
  return url;
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 0;
    this.pending = new Map();
    this.events = new Map();
    ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const waiter = this.pending.get(message.id);
        if (waiter) {
          this.pending.delete(message.id);
          if (message.error) waiter.reject(new Error(message.error.message));
          else waiter.resolve(message.result);
        }
      } else {
        for (const callback of this.events.get(message.method) ?? []) callback(message.params);
      }
    });
  }
  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });
    return new CdpClient(ws);
  }
  on(method, callback) {
    const callbacks = this.events.get(method) ?? [];
    callbacks.push(callback);
    this.events.set(method, callbacks);
    return () => this.events.set(method, callbacks.filter((item) => item !== callback));
  }
  send(method, params = {}) {
    const id = ++this.nextId;
    const waiting = deferred();
    this.pending.set(id, waiting);
    this.ws.send(JSON.stringify({ id, method, params }));
    return waiting.promise;
  }
  close() { this.ws.close(); }
}

async function pollJson(url, timeoutMs = 10000) {
  const stopAt = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < stopAt) {
    try {
      const response = await fetch(url);
      if (response.ok) return await response.json();
      lastError = new Error(`CDP returned ${response.status}`);
    } catch (error) { lastError = error; }
    await delay(100);
  }
  throw new Error(`Chrome DevTools endpoint did not become available: ${lastError}`);
}

async function launchChrome(chromePath) {
  const profile = await mkdtemp(path.join(tmpdir(), 'personalwebsite-e2-chrome-'));
  const activePortPath = path.join(profile, 'DevToolsActivePort');
  const child = spawn(chromePath, [
    '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-gpu',
    '--disable-dev-shm-usage', '--no-proxy-server', '--remote-debugging-address=127.0.0.1',
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
  ], { stdio: 'ignore', windowsHide: true });
  try {
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) throw new Error(`Chrome exited early with code ${child.exitCode}`);
      try {
        const [portText] = (await readFile(activePortPath, 'utf8')).split(/\r?\n/);
        const port = Number(portText);
        if (Number.isInteger(port) && port > 0) {
          const targets = await pollJson(`http://127.0.0.1:${port}/json/list`);
          const target = targets.find((item) => item.type === 'page');
          if (target?.webSocketDebuggerUrl) return { child, profile, port, target };
        }
      } catch { /* Chrome is still starting. */ }
      await delay(100);
    }
    throw new Error('Chrome did not publish a CDP target within 15 seconds.');
  } catch (error) {
    child.kill();
    await rm(profile, { recursive: true, force: true });
    throw error;
  }
}

async function evaluate(cdp, expression) {
  const result = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text ?? 'Page evaluation failed.');
  return result.result?.value;
}

function safeName(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || 'page';
}

export async function auditUrls({ urls, widths = DEFAULT_WIDTHS, outDir, chromePath = process.env.CHROME_PATH || DEFAULT_CHROME, keyboardTabs = 8, cookies = [] }) {
  if (!Array.isArray(urls) || urls.length === 0) throw new Error('Provide at least one --url loopback target.');
  const parsedUrls = urls.map(validateLoopbackUrl);
  const normalizedWidths = [...new Set(widths.map(Number))];
  if (normalizedWidths.length === 0) throw new Error('Provide at least one viewport width.');
  if (normalizedWidths.some((width) => !Number.isInteger(width) || width < 240 || width > 3000)) throw new Error('Widths must be integers between 240 and 3000 pixels.');
  const resultDir = outDir ? path.resolve(outDir) : await mkdtemp(path.join(tmpdir(), 'personalwebsite-e2-results-'));
  await mkdir(resultDir, { recursive: true });
  const chrome = await launchChrome(chromePath);
  const cdp = await CdpClient.connect(chrome.target.webSocketDebuggerUrl);
  const results = [];
  try {
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    for (let u = 0; u < parsedUrls.length; u++) {
      const url = parsedUrls[u];
      for (const width of normalizedWidths) {
        const consoleErrors = [];
        const failedRequests = [];
        const blockedExternalRequests = [];
        const requestUrls = new Map();
        await cdp.send('Network.enable');
        const cleanups = [
          cdp.on('Runtime.exceptionThrown', (event) => consoleErrors.push({ type: 'uncaught', text: event.exceptionDetails?.text ?? event.exceptionDetails?.exception?.description ?? 'Uncaught exception' })),
          cdp.on('Runtime.consoleAPICalled', (event) => { if (event.type === 'error') consoleErrors.push({ type: 'console', text: event.args?.map((arg) => arg.value ?? arg.description ?? '').join(' ') }); }),
          cdp.on('Log.entryAdded', (event) => { if (event.entry?.level === 'error') consoleErrors.push({ type: 'log', text: event.entry.text }); }),
          cdp.on('Network.requestWillBeSent', (event) => requestUrls.set(event.requestId, event.request.url)),
          cdp.on('Network.loadingFailed', (event) => failedRequests.push({ url: requestUrls.get(event.requestId) ?? '(unknown request)', error: event.errorText })),
          cdp.on('Fetch.requestPaused', (event) => {
            let allowed = false;
            try {
              const requestUrl = new URL(event.request.url);
              const hostname = requestUrl.hostname.toLowerCase().replace(/^\[|\]$/g, '');
              allowed = ['http:', 'https:'].includes(requestUrl.protocol) && Boolean(requestUrl.port) && ['localhost', '127.0.0.1', '::1'].includes(hostname);
            } catch { /* Non-HTTP resources are blocked. */ }
            (async () => {
              try {
                if (allowed) await cdp.send('Fetch.continueRequest', { requestId: event.requestId });
                else {
                  blockedExternalRequests.push(event.request.url);
                  await cdp.send('Fetch.failRequest', { requestId: event.requestId, errorReason: 'BlockedByClient' });
                }
              } catch { /* Interception may already be resolved; ignore. */ }
            })();
          }),
        ];
        await cdp.send('Fetch.enable', { patterns: [{ urlPattern: '*', requestStage: 'Request' }] });
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
        await cdp.send('Page.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
        await cdp.send('Network.clearBrowserCookies');
        for (const cookie of cookies) await cdp.send('Network.setCookie', { ...cookie, url: url.origin, path: cookie.path ?? '/' });
        const loaded = deferred();
        const removeLoad = cdp.on('Page.loadEventFired', loaded.resolve);
        const navigation = await cdp.send('Page.navigate', { url: url.toString() });
        if (navigation.errorText) throw new Error(`Navigation failed for ${url}: ${navigation.errorText}`);
        await Promise.race([loaded.promise, delay(15000).then(() => { throw new Error(`Timed out loading ${url}`); })]);
        removeLoad();
        await delay(350);
        await evaluate(cdp, 'document.fonts?.ready ?? Promise.resolve()');
        const metrics = await evaluate(cdp, `(() => {
          const width = window.innerWidth;
          const offenders = [...document.querySelectorAll('body *')].map((el) => {
            const r = el.getBoundingClientRect();
            const s = getComputedStyle(el);
            return { tag: el.tagName.toLowerCase(), id: el.id || null, className: typeof el.className === 'string' ? el.className.slice(0,120) : null, text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0,100), left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), position: s.position, display: s.display, visibility: s.visibility };
          }).filter((x) => x.width > 0 && x.display !== 'none' && x.visibility !== 'hidden' && (x.left < -1 || x.right > width + 1)).slice(0,20);
          return { viewportWidth: width, viewportHeight: window.innerHeight, documentWidth: document.documentElement.scrollWidth, bodyWidth: document.body?.scrollWidth ?? 0, horizontalOverflow: Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth ?? 0) > width + 1, direction: document.documentElement.dir || getComputedStyle(document.documentElement).direction, language: document.documentElement.lang || null, title: document.title, url: location.href, offenderCount: offenders.length, offenders };
        })()`);
        const focus = [];
        await evaluate(cdp, 'document.body?.focus()');
        for (let tab = 0; tab < keyboardTabs; tab++) {
          await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 });
          await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 });
          focus.push(await evaluate(cdp, `(() => {
            const el = document.activeElement; const r = el?.getBoundingClientRect(); const s = el ? getComputedStyle(el) : null;
            const text = (el?.innerText || el?.getAttribute('aria-label') || el?.getAttribute('title') || '').trim().slice(0,100);
            const visible = !!el && el !== document.body && el !== document.documentElement && !!r && r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
            const inViewport = !!r && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight;
            const focusedStyle = !!s && (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 || s.boxShadow !== 'none');
            return { tag: el?.tagName?.toLowerCase() ?? null, id: el?.id || null, role: el?.getAttribute?.('role') || null, text, visible, inViewport, hasFocusStyle: focusedStyle, outlineStyle: s?.outlineStyle ?? null, outlineWidth: s?.outlineWidth ?? null };
          })()`));
        }
        const screenshot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, fromSurface: true });
        const screenshotName = `page-${u + 1}-${safeName(url.pathname)}-${width}px.png`;
        await writeFile(path.join(resultDir, screenshotName), Buffer.from(screenshot.data, 'base64'));
        results.push({ url: url.toString(), width, ...metrics, keyboardTabs: focus, consoleErrors: [...consoleErrors], failedRequests: [...failedRequests], blockedExternalRequests: [...blockedExternalRequests], screenshot: screenshotName });
        await cdp.send('Fetch.disable');
        for (const cleanup of cleanups) cleanup();
      }
    }
  } finally {
    cdp.close();
    chrome.child.kill();
    await rm(chrome.profile, { recursive: true, force: true, maxRetries: 12, retryDelay: 250 });
  }
  const report = { capturedAt: new Date().toISOString(), browser: 'Chrome Headless via CDP', widths: normalizedWidths, urls: parsedUrls.map((url) => url.toString()), results, note: 'Measurements only; this report is not a Lighthouse, WCAG conformance, or full accessibility audit.' };
  const reportPath = path.join(resultDir, 'report.json');
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  return { report, reportPath, outDir: resultDir };
}

async function parseArgs(args) {
  const options = { urls: [], widths: DEFAULT_WIDTHS, keyboardTabs: 8 };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--url') options.urls.push(args[++i]);
    else if (arg === '--widths') options.widths = args[++i].split(',').map(Number);
    else if (arg === '--out') options.outDir = args[++i];
    else if (arg === '--chrome') options.chromePath = args[++i];
    else if (arg === '--tabs') options.keyboardTabs = Number(args[++i]);
    else if (arg === '--cookie') {
      const raw = args[++i];
      const separator = raw?.indexOf('=') ?? -1;
      const name = separator > 0 ? raw.slice(0, separator) : '';
      const value = separator > 0 ? raw.slice(separator + 1) : '';
      if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(name) || /[;\r\n]/.test(value)) throw new Error('--cookie must be a local test cookie in name=value form.');
      options.cookies ??= [];
      options.cookies.push({ name, value });
    }
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (!Number.isInteger(options.keyboardTabs) || options.keyboardTabs < 0 || options.keyboardTabs > 50) throw new Error('--tabs must be an integer from 0 to 50.');
  return options;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const { report, reportPath, outDir } = await auditUrls(await parseArgs(process.argv.slice(2)));
    const overflows = report.results.filter((item) => item.horizontalOverflow).length;
    const errors = report.results.reduce((sum, item) => sum + item.consoleErrors.length, 0);
    console.log(JSON.stringify({ reportPath, outDir, observations: report.results.length, horizontalOverflowObservations: overflows, runtimeErrorObservations: errors, note: report.note }, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
