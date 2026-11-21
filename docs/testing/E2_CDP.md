# E2 local browser measurement harness

`tests/e2/cdp-audit.mjs` uses the installed Chrome headless binary and Node's built-in WebSocket client to inspect explicitly supplied local pages. It does not start or change the frontend/API, and it refuses non-loopback targets or URLs without an explicit port. Keep the frontend and any API fixture bound to loopback. Do not pass production, staging, public-network, or personal-account URLs.

The report captures, for each URL and viewport:

- viewport and document widths, horizontal overflow, and the first horizontal-overflowing elements;
- document locale/direction and page title;
- uncaught exceptions, `console.error`, browser error-log entries, and failed network requests;
- a short keyboard Tab sequence with focused element visibility, viewport placement, and computed focus styling;
- a PNG screenshot.

These are measurements and observations. The harness does not calculate Lighthouse scores or establish WCAG conformance. Keyboard checks cover only the configured number of Tab presses; they are not a complete keyboard or assistive-technology audit.

## Validate the harness itself

From the repository root, with the configured Chrome installation available:

```powershell
node --check tests/e2/cdp-audit.mjs
node --test tests/e2/cdp-audit.test.mjs
```

The test starts its own temporary loopback fixture server, intentionally includes one RTL overflow case and one console-error case, and checks that the harness records them, observes visible keyboard focus, and writes screenshots. This validates the harness only; it is not evidence about `apps/web`.

## Audit a stable local frontend checkpoint

After the frontend owner confirms that build and HTTP tests passed and the checkpoint is ready, start that exact frontend build on loopback. Use only a local test API fixture if the routes need API content; do not connect the browser audit to a production or personal service. Supply each route/locale explicitly, for example:

```powershell
node tests/e2/cdp-audit.mjs `
  --url http://127.0.0.1:3187/fa `
  --url http://127.0.0.1:3187/en `
  --url http://127.0.0.1:3187/tr `
  --url http://127.0.0.1:3187/fa/articles `
  --url http://127.0.0.1:3187/en/articles
```

The default widths are 320, 390, 768, 1024, and 1440 CSS pixels. To change them, pass `--widths 320,390,768,1024,1440`. `--out <directory>` stores `report.json` and screenshots at an explicit location; without it, artifacts go under the system temporary directory. `--tabs <count>` sets the keyboard Tab sample (default 8, maximum 50). To select a different installed binary, pass `--chrome <path>` or set `CHROME_PATH`.

Record the exact checkpoint/build, routes/locales, date, output directory, browser version if independently captured, and findings in the execution report. Do not treat an empty finding list as a full accessibility, performance, or SEO pass.
