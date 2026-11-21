import { test } from "node:test";
import { strict as assert } from "node:assert";
import { access } from "node:fs/promises";

test("approved local fonts and their licenses are present", async () => {
  for (const file of ["Vazirmatn.woff2", "InterVariable.woff2", "OFL-Vazirmatn.txt", "OFL-Inter.txt"]) {
    await assert.doesNotReject(access(`public/assets/${file}`));
  }
});
