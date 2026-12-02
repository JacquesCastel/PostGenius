import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("contrôle de santé : les sondes de robots (fausses Server Actions) ne comptent pas comme des erreurs", () => {
  const sh = fs.readFileSync(new URL("../health-check.sh", import.meta.url), "utf8");
  assert.match(sh, /grep -v 'Server Action'/);
  assert.match(sh, /grep -v 'Server Reference ID did not match'/);
  // les vraies erreurs restent comptées
  assert.match(sh, /grep -iE 'error\|exception\|fatal\|ECONNREFUSED\|EACCES'/);
});
