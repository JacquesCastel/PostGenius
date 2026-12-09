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
  assert.ok(out.startsWith(BLOCK_START) && out.includes(BLOCK_END) && out.includes(FREE));
  assert.equal(extractFreeNotes(out), FREE);
  assert.ok(compileWritingProfile(full).length <= MAX_COMPILED_CHARS);
  assert.ok(out.length > 600, "dépasse les 600 caractères que clippent MCP et le compagnon");
});

test("limites des autres lecteurs de styleNotes (documentées, pas modifiées)", () => {
  assert.match(read("lib/mcp.js"), /clip\(extractFreeNotes\(u\?\.styleNotes\), 600\)/);
  assert.ok(!/styleNotes|Ton par défaut/.test(read("lib/profileCompanion.js")), "le compagnon ne propose plus ni consignes libres ni ton : ils passent par les réglages");
  assert.ok(!/styleNotes/.test(read("lib/styleAnalysis.js")), "l'analyse ne produit plus de texte de style : le vocabulaire est compté par le code");
});

// ── Stockage : aucun écrivain de styleNotes ne perd ni ne coupe le bloc ─────
import { withFreeNotes, appendFreeNotes, withWritingProfile, publicStyleNotes, blockOf } from "../lib/writingProfile/index.js";

test("store : un profil enregistré écrit notes libres + bloc ; l'interface ne voit que les notes libres", () => {
  const w = withWritingProfile({ styleNotes: "Écris court." }, { tone: { warmth: 3 }, sourcing: { strict: true } });
  assert.ok(w.styleNotes.startsWith(BLOCK_START) && w.styleNotes.includes("Écris court."));
  assert.equal(w.writingProfile.freeNotes, "Écris court.");
  assert.equal(publicStyleNotes(w.styleNotes), "Écris court.");
});

test("store : modifier les notes libres recompile le bloc, sans doublon ni perte", () => {
  const cur = withWritingProfile({ styleNotes: "" }, full);
  const n = withFreeNotes(cur, "Nouvelle consigne.");
  assert.equal(publicStyleNotes(n.styleNotes), "Nouvelle consigne.");
  assert.equal(n.styleNotes.split(BLOCK_START).length, 2, "un seul bloc");
  assert.equal(blockOf(n.styleNotes), blockOf(cur.styleNotes));
  assert.equal(n.writingProfile.freeNotes, "Nouvelle consigne.");
});

test("store : sans profil, un bloc orphelin est recopié tel quel ; sans bloc, comportement historique", () => {
  const orphan = `Avant.\n\n${BLOCK_START}\nx\n${BLOCK_END}`;
  const o2 = withFreeNotes({ styleNotes: orphan }, "Après.").styleNotes;
  assert.ok(o2.startsWith(`${BLOCK_START}\nx\n${BLOCK_END}`) && publicStyleNotes(o2) === "Après.");
  assert.deepEqual(withFreeNotes({ styleNotes: "a" }, "b c"), { styleNotes: "b c" });
  assert.deepEqual(withFreeNotes({ styleNotes: "a" }, "  "), { styleNotes: null });
});

test("store : l'import d'analyse plafonne les notes libres seules, le bloc survit", () => {
  const cur = withWritingProfile({ styleNotes: "A." }, full);
  const n = appendFreeNotes(cur, "x".repeat(2000), 1400);
  assert.ok(publicStyleNotes(n.styleNotes).length <= 1400);
  assert.ok(n.styleNotes.includes(BLOCK_END));
});

test("store : profil invalide refusé avec code, retrait du profil conserve les notes libres sans bloc", () => {
  assert.throws(() => withWritingProfile({}, { couleur: 1 }), (e) => e.code === "invalid_writing_profile");
  const cur = withWritingProfile({ styleNotes: "Garde-moi." }, { ...full, freeNotes: undefined });
  assert.deepEqual(withWritingProfile(cur, null), { styleNotes: "Garde-moi.", writingProfile: null });
});
