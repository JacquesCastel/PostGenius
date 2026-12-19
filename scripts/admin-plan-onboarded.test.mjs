// Passer un compte d'agence à une autre offre depuis l'administration ne doit pas le renvoyer à l'assistant de première configuration.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const route = fs.readFileSync(new URL("../app/api/admin/users/[id]/route.js", import.meta.url), "utf8");
const page = fs.readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");
test("le changement de plan hors agence marque le compte comme déjà configuré", () => {
  assert.match(route, /isAgencyPlan\(before\?\.plan\) && !isAgencyPlan\(body\.plan\) && !before\.onboardedAt\) data\.onboardedAt = new Date\(\)/);
});
test("c'est bien l'écran d'agence qui dispense du wizard (cause du symptôme)", () => {
  assert.match(page, /if \(!profile\?\.onboardedAt && !user\.isSuperAdmin && !agencyHome/);
});
