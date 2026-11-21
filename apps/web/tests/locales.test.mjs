import { test } from "node:test";
import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";

const localeSource = await readFile("src/i18n/locales.ts", "utf8");
const layoutSource = await readFile("src/app/[locale]/layout.tsx", "utf8");
const rootLayoutSource = await readFile("src/app/(root)/layout.tsx", "utf8");
const rootPageSource = await readFile("src/app/(root)/page.tsx", "utf8");
const shellSource = await readFile("src/components/site-shell.tsx", "utf8");

test("locale foundation supports only fa/en/tr with fa RTL and en/tr LTR", () => {
  assert.match(localeSource, /\["fa",\s*"en",\s*"tr"\]/);
  assert.match(localeSource, /fa:\s*"rtl"/);
  assert.match(localeSource, /en:\s*"ltr"/);
  assert.match(localeSource, /tr:\s*"ltr"/);
});

test("localized layout rejects unsupported routes and sets document language and direction", () => {
  assert.match(layoutSource, /if \(!isLocale\(value\)\) notFound\(\)/);
  assert.match(layoutSource, /<html lang=\{locale\} dir=\{localeDirection\[locale\]\}/);
  assert.match(layoutSource, /data-theme=\{initialTheme\}/);
});

test("root route redirects to Persian and shell links target existing routes", () => {
  assert.match(rootPageSource, /redirect\("\/fa"\)/);
  assert.match(shellSource, /router\.push\(`\/\$\{event\.target\.value\}`\)/);
  assert.match(shellSource, /aria-current=\{pathname === `\/\$\{locale\}` \? "page" : undefined\}/);
  assert.match(shellSource, /href=\{`\/\$\{locale\}\/about`\}/);
  assert.match(shellSource, /href=\{`\/\$\{locale\}\/contact`\}/);
  assert.match(shellSource, /href=\{`\/\$\{locale\}\/resources`\}/);
});

test("theme preference is applied from request cookie and persisted on toggle", () => {
  assert.match(layoutSource, /site-theme=\(dark\|light\)/);
  assert.match(shellSource, /useState<"light" \| "dark">\(initialTheme\)/);
  assert.match(shellSource, /document\.cookie = `site-theme=\$\{nextTheme\}/);
  assert.match(localeSource, /fallback for another locale/);
  assert.match(rootLayoutSource, /lang="fa" dir="rtl"/);
});
