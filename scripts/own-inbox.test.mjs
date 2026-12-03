import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const s = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("la boîte de réception ne garde que des nombres et des liens, 60 jours", () => {
  assert.match(s("prisma/schema.prisma"), /model UserNotification/);
  assert.match(s("lib/ownNotify.js"), /OWN_NOTIFICATION_DAYS = 60/);
  assert.doesNotMatch(s("lib/ownNotify.js"), /commentText|quotes/);
});

test("elle est alimentée là où une personne hors agence reçoit déjà un push", () => {
  const pc = s("lib/pageComments.js");
  assert.match(pc, /notifyOwn\(user\.id, \{ kind: "new_leads"/);
  assert.match(pc, /notifyOwn\(client\.id, \{ kind: "page_comment"/);
});

test("la route est filtrée par utilisateur, la cloche est montrée hors agence, et l'effacement LinkedIn la vide", () => {
  const r = s("app/api/notifications/route.js");
  assert.match(r, /getEffectiveUserId/);
  assert.match(r, /where: \{ userId \}/);
  assert.match(s("app/app/page.js"), /endpoint="\/api\/notifications"/);
  assert.match(s("components/AgencyExtras.js"), /endpoint = "\/api\/agency\/notifications"/);
  assert.match(s("app/api/linkedin/delete-data/route.js"), /userNotification\.deleteMany/);
});
