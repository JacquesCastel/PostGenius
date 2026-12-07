import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { loadModule } from "./_harness.mjs";

const read = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");

test("withAiUser : la tâche automatique nomme l'utilisateur traité, sans écraser un contexte déjà attribué", async () => {
  const { runWithAiContext, withAiUser } = await loadModule("lib/aiLedger.js");
  const als = globalThis.__aiContext;
  const seen = (ctx, uid) => runWithAiContext(ctx, () => withAiUser(uid, () => als.getStore()));
  assert.equal(seen({ feature: "/job/copilote-automatique" }, "u1").userId, "u1");
  assert.equal(seen({ feature: "/job/copilote-automatique" }, "u1").feature, "/job/copilote-automatique");
  assert.equal(seen({ feature: "/job/x", userId: "u0" }, "u1").userId, "u0");
  assert.equal(await withAiUser("u1", () => als.getStore()), undefined); // hors tâche : rien n'est ajouté
});

test("l'autopilote éditorial : ses deux appels IA passent par un wrapper qui rattache l'utilisateur, et le fichier gelé reste intact", () => {
  assert.match(read("lib/campaign.js"), /export function generateText\(user, \.\.\.args\) \{\s*return withAiUser\(user\?\.id/);
  assert.match(read("lib/editorial/recommendations.js"), /export function generateRecommendations\(userId, opts\) \{\s*return withAiUser\(userId/);
  assert.match(read("lib/aiLedger.js"), /export function withAiUser/);
});
