// Branchement du profil de rédaction avancé SANS toucher au moteur éditorial gelé.
// Le bloc compilé voyage dans User.styleNotes ; ces tests prouvent que le moteur le consomme tel quel
// et figent les limites des autres lecteurs de styleNotes. Lancer : node --test scripts/writing-profile-integration.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { compileStyleNotes, extractFreeNotes, compileWritingProfile, MAX_COMPILED_CHARS, BLOCK_START, BLOCK_END } from "../lib/writingProfile/index.js";

const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const read = (f) => fs.readFileSync(f, "utf8");

test("moteur gelé : empreintes conformes à docs/demo-editoriale/gel-demo-empreintes.md", () => {
  const doc = read("docs/demo-editoriale/gel-demo-empreintes.md");
  const rows = [...doc.matchAll(/`((?:app|lib)[^`]+)`\s*\|\s*`([0-9a-f]{64})`/g)];
  assert.ok(rows.length >= 20, "empreintes lues");
  assert.ok(rows.some(([, p]) => p === "app/api/generate/route.js"));
  for (const [, p, h] of rows) assert.equal(sha(p), h, `${p} modifié`);
});

test("le moteur injecte profile.styleNotes tel quel (aucune coupe, aucun clip)", () => {
  const src = read("app/api/generate/route.js");
  assert.match(src, /\$\{profile\.styleNotes\}/);
  assert.ok(!/styleNotes\s*\)?\s*\.slice|clip\([^)]*styleNotes|styleNotes\.substring/.test(src));
});

const FREE = "Écris court.\nPas de jargon.";
const full = {
  freeNotes: FREE, tone: { warmth: 3 }, persona: { voice: "je" }, emoji: { policy: "none" },
  hashtags: { mode: "closedList", list: ["#Vercea", "#B2B"], max: 3 },
  closing: { style: "reflectiveQuestion" }, sourcing: { strict: true },
  orthography: [{ write: "Vercéa", neverWrite: ["Vercea"] }], bannedPhrases: ["game-changer"],
};

test("styleNotes allongé : notes libres + bloc, bloc borné, aller-retour sans perte", () => {
  const out = compileStyleNotes(full);
  assert.ok(out.startsWith(FREE) && out.includes(BLOCK_START) && out.includes(BLOCK_END));
  assert.equal(extractFreeNotes(out), FREE);
  assert.ok(compileWritingProfile(full).length <= MAX_COMPILED_CHARS);
  assert.ok(out.length > 600, "dépasse les 600 caractères que clippent MCP et le compagnon");
});

test("limites des autres lecteurs de styleNotes (documentées, pas modifiées)", () => {
  assert.match(read("lib/mcp.js"), /clip\(u\?\.styleNotes, 600\)/);
  assert.match(read("lib/profileCompanion.js"), /styleNotes: \{ label: "Consignes d'écriture", max: 600 \}/);
  assert.match(read("lib/styleAnalysis.js"), /\.slice\(0, 1200\)/);
});
