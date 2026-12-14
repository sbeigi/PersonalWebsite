import { test } from "node:test";
import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";

const inboxSource = await readFile("src/components/admin-lifecycle-inbox.tsx", "utf8");

test("admin lifecycle inbox reads no-store retention preview and renders its state", () => {
  assert.match(inboxSource, /fetch\("\/api\/backend\/admin\/contact\/retention-preview", \{ cache: "no-store" \}\)/);
  assert.match(inboxSource, /retention\.enabled \? text\.retentionEnabled : text\.retentionDisabled/);
  assert.match(inboxSource, /retention\.eligibleSoftDeletedCount/);
  assert.match(inboxSource, /retention\.retentionDays/);
  assert.match(inboxSource, /retention\.cutoffUtc/);
  assert.match(inboxSource, /retentionError \? .*text\.retentionUnavailable/s);
  for (const label of ["نگهداری پیام‌های تماس", "Contact message retention", "İletişim mesajı saklama"]) {
    assert.ok(inboxSource.includes(label), `missing localized retention label: ${label}`);
  }
});
