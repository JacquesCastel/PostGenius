// Application des règles de rédaction APRÈS génération, sans toucher au moteur gelé (enveloppe + réécriture d'adresse).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { applyRulesToGeneration } from "../lib/generationRules.js";

const PROFILE = {
  emoji: { policy: "none" },
  hashtags: { mode: "closedList", list: ["#Vercea", "#B2B"], max: 2 },
  orthography: [{ write: "Vercéa", neverWrite: ["Vercea"] }],
  bannedPhrases: ["game-changer"],
};

test("post simple : emojis retirés, graphie imposée, hashtags filtrés ; rapport joint", () => {
  const { body, report } = applyRulesToGeneration({ text: "Vercea change tout 🚀\n\n#vercea #motivation #B2B", why: "x" }, PROFILE);
  assert.equal(body.text.includes("🚀"), false);
  assert.match(body.text, /Vercéa/);
  assert.match(body.text, /#Vercea/); assert.ok(!/#motivation/.test(body.text));
  assert.equal(body.why, "x", "les autres champs sont intacts");
  assert.ok(Array.isArray(body.writingRules) && report.length === 1);
});

test("variantes et séries : chaque texte est traité, l'ordre et les autres champs sont conservés", () => {
  const v = applyRulesToGeneration({ variants: [{ text: "A 🚀", extra: 1 }, { text: "B" }] }, PROFILE).body;
  assert.equal(v.variants[0].text, "A"); assert.equal(v.variants[0].extra, 1); assert.equal(v.variants[1].text, "B");
  const s = applyRulesToGeneration({ posts: [{ text: "Vercea 🚀" }] }, PROFILE).body;
  assert.equal(s.posts[0].text, "Vercéa");
});

test("expressions interdites : signalées, jamais réécrites", () => {
  const { body } = applyRulesToGeneration({ text: "Un vrai game-changer" }, PROFILE);
  assert.equal(body.text, "Un vrai game-changer");
  assert.ok(body.writingRules[0].violations.length >= 1);
});

test("sans profil, profil invalide ou rien à corriger : le corps est renvoyé tel quel (même référence)", () => {
  const b = { text: "Rien à corriger ici. Et vous, que changeriez-vous ?" };
  assert.equal(applyRulesToGeneration(b, null).body, b);
  assert.equal(applyRulesToGeneration(b, { couleur: 1 }).body, b);
  assert.equal(applyRulesToGeneration(b, { emoji: { policy: "none" } }).body, b);
  assert.equal(applyRulesToGeneration(null, PROFILE).body, null);
});

test("câblage : /api/generate est réécrit vers l'enveloppe, qui refuse tout appel direct et ne perd jamais une génération", () => {
  const cfg = fs.readFileSync("next.config.mjs", "utf8");
  assert.match(cfg, /beforeFiles: \[\s*\{ source: "\/api\/generate", destination: "\/api\/generate-regles" \}/);
  const r = fs.readFileSync("app/api/generate-regles/route.js", "utf8");
  assert.match(r, /x-vercea-route"\) !== "\/api\/generate"/);
  assert.match(r, /if \(!res\?\.ok\) return res;/);
  assert.match(r, /catch \(e\)[\s\S]*return res;/);
});

test("le moteur éditorial gelé n'est pas modifié", () => {
  const doc = fs.readFileSync("docs/demo-editoriale/gel-demo-empreintes.md", "utf8");
  const h = [...doc.matchAll(/`(app\/api\/generate\/route\.js)`\s*\|\s*`([0-9a-f]{64})`/g)][0];
  assert.equal(crypto.createHash("sha256").update(fs.readFileSync(h[1])).digest("hex"), h[2]);
});
