import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("export : secrets exclus, périmètre dérivé du schéma, réservé à la personne connectée", () => {
  const lib = read("lib/accountData.js");
  assert.match(lib, /SECRET_FIELD = \/password\|token\|secret\|hash\|apikey/);
  assert.ok(lib.includes("Prisma.dmmf.datamodel.models") && lib.includes('f.name === "userId"'), "tables rattachées par userId, lues dans le schéma");
  const r = read("app/api/account/export/route.js");
  assert.ok(r.includes("session?.support") && r.includes("session.clientId !== userId"), "ni vue support ni vue client");
  assert.ok(r.includes("account-export:"), "limite de débit");
  assert.ok(r.includes("getUserId(req)") && !r.includes("getEffectiveUserId"), "compte réel, pas l'utilisateur effectif");
});

test("suppression : mot de passe, mot SUPPRIMER, refus admin / propriétaire d'agence / client géré, Stripe d'abord, IA anonymisée", () => {
  const r = read("app/api/account/route.js");
  for (const needle of ['CONFIRM_WORD = "SUPPRIMER"', "bcrypt.compare", 'user.role === "admin"', 'agencyMembership?.role === "owner"', "agency_client", "subscriptions.cancel", "anonymizeAiCalls(userId)", "deleteJob(userId", "deleteFiles(files)", "exclusiveFiles(userId", "res.cookies.delete(SESSION_COOKIE)", "session?.support", "getUserId(req)"]) assert.ok(r.includes(needle), needle);
  assert.ok(!r.includes("getEffectiveUserId"), "jamais l'utilisateur effectif");
  assert.ok(r.indexOf("subscriptions.cancel") < r.indexOf("prisma.user.delete"), "résiliation avant suppression");
  assert.ok(r.indexOf("anonymizeAiCalls") < r.indexOf("prisma.user.delete"), "anonymisation avant suppression");
});

test("l'écran propose l'export et la suppression avec confirmation, hors vue client", () => {
  const c = read("components/AccountDataPanel.js");
  assert.ok(c.includes('href="/api/account/export"') && c.includes('confirm.trim() !== "SUPPRIMER"'));
  assert.ok(read("app/app/page.js").includes("{!clientName && <AccountDataPanel />}"));
});

test("suppression : seuls les fichiers non référencés par un autre compte sont effacés", () => {
  const lib = read("lib/accountData.js");
  assert.ok(lib.includes("export async function exclusiveFiles") && lib.includes("userId: { not: userId }"));
  assert.ok(lib.includes("prisma.mediaAsset.findMany({ where: { userId }"), "propriété de la médiathèque");
  assert.ok(!read("app/api/account/route.js").includes("fileRefs("), "plus de suppression sur simple lecture des adresses");
});
