import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const src = fs.readFileSync(new URL("../app/api/linkedin/stats/route.js", import.meta.url), "utf8");

test("statistiques de page : jeton expiré → pas d'appel LinkedIn, demande de reconnexion", () => {
  const iExpired = src.indexOf("acc.orgExpiresAt < new Date()");
  const iFetch = src.indexOf("await fetch(");
  assert.ok(iExpired > 0 && iExpired < iFetch, "contrôle de l'expiration avant l'appel");
  assert.ok(src.includes('code: "org_token_expired"'));
});

test("statistiques de page : 401 de LinkedIn → jeton marqué expiré et message de reconnexion (pas le message brut)", () => {
  const i = src.indexOf("aggRes.status === 401");
  assert.ok(i > 0);
  const block = src.slice(i, i + 700);
  assert.ok(block.includes("orgExpiresAt: new Date(Date.now() - 1000)") && block.includes("RECONNECT_MESSAGE") && block.includes("status: 401"));
  assert.ok(i < src.indexOf("if (!aggRes.ok)"), "traité avant l'erreur générique");
});
