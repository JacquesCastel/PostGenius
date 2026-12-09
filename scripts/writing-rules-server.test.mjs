// Garanties après génération pour les rédacteurs hors /api/generate (campagnes, séries de réutilisation, événements, réécriture du score).
// Lancer : node --test scripts/writing-rules-server.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { loadModule } from "./_harness.mjs";
import { applyRulesToText } from "../lib/generationRules.js";
import * as W from "../lib/writingProfile/index.js";

const RAW = "Le récit change tout 🚀 — vraiment.\n\nQu'en pensez-vous ?\n\n#motivation #success #b2b #vercea";
const profile = (o) => W.validateWritingProfile({ emoji: { policy: "none" }, hashtags: { mode: "closedList", list: ["#Vercea"], max: 1 }, ...o }).profile;

test("applyRulesToText : émojis, tirets et hashtags corrigés ; sans profil le texte est inchangé", () => {
  const r = applyRulesToText(RAW, profile({}));
  assert.ok(!/🚀|—/.test(r.text), r.text);
  assert.deepEqual(r.text.match(/#\p{L}+/gu), ["#Vercea"]);
  assert.ok(r.report.changes.length >= 2);
  assert.deepEqual(applyRulesToText(RAW, null), { text: RAW, report: null });
  assert.deepEqual(applyRulesToText(RAW, { couleur: 1 }), { text: RAW, report: null }, "profil invalide : texte inchangé");
  assert.deepEqual(applyRulesToText("", profile({})), { text: "", report: null });
});

async function server(user, { throws = false } = {}) {
  return loadModule("lib/writingRulesServer.js", {
    prisma: { user: { findUnique: async () => { if (throws) throw new Error("base indisponible"); return user; } } },
    stubs: { applyRulesToText },
  });
}

test("applyUserWritingRules : lit le profil de la personne et applique ses règles", async () => {
  const { applyUserWritingRules } = await server({ writingProfile: profile({}) });
  const out = await applyUserWritingRules("u1", RAW);
  assert.ok(!/🚀|—/.test(out));
  assert.match(out, /#Vercea/);
});

test("applyUserWritingRules : jamais bloquant (sans profil, sans utilisateur, base en panne)", async () => {
  assert.equal(await (await server({ writingProfile: null })).applyUserWritingRules("u1", RAW), RAW);
  assert.equal(await (await server(null)).applyUserWritingRules("u1", RAW), RAW);
  assert.equal(await (await server({ writingProfile: profile({}) })).applyUserWritingRules(null, RAW), RAW);
  const err = console.error; console.error = () => {};
  try { assert.equal(await (await server(null, { throws: true })).applyUserWritingRules("u1", RAW), RAW); } finally { console.error = err; }
  assert.equal(await (await server({ writingProfile: profile({}) })).applyUserWritingRules("u1", undefined), undefined);
});

test("câblage : campagnes (donc séries de réutilisation et autopilote), événements et réécriture du score appliquent les règles", () => {
  const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  assert.match(read("lib/campaign.js"), /text: await applyUserWritingRules\(user\.id, stripAiDashes\(parsed\.text\)\)/);
  assert.match(read("lib/repurpose.js"), /generateText\(author,/, "la série de réutilisation passe par generateText");
  assert.match(read("app/api/events/[id]/generate/route.js"), /p\.text = await applyUserWritingRules\(userId, stripAiDashes\(p\.text\)\)/);
  assert.match(read("app/api/score/rewrite/route.js"), /const out = await applyUserWritingRules\(userId, stripAiDashes\(parsed\.text\)\)/);
  assert.match(read("lib/writingRulesServer.js"), /catch \(e\)[\s\S]*return text/);
});
