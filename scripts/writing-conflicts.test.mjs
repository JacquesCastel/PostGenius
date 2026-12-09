// Hiérarchie des règles (P1 structurées > P2 remarques > P3 style déduit) et détection des conflits. Lancer : node --test scripts/writing-conflicts.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import * as W from "../lib/writingProfile/index.js";

const P = (o = {}) => ({ emoji: { policy: "none" }, persona: { voice: "je" }, ...o });
const d = (text, profile = P()) => W.classifyRemark(text, profile);

test("exemples du brief : emojis, tiret, hashtag, nous", () => {
  assert.equal(d("Ajoute des emojis").decision, "conflict");
  assert.match(d("Ajoute des emojis").reason, /Remplacée par votre réglage Niveau 1 · Emojis/);
  assert.equal(d("ne plus utiliser de —").decision, "redundant");
  assert.equal(d("Écris uniquement à la 1re personne du pluriel (nous)").decision, "conflict");
  assert.equal(d("Écris à la première personne du pluriel").decision, "conflict");
  const h = d("ajoute le # communication btob");
  assert.equal(h.decision, "migrate"); assert.equal(h.path, "hashtags");
  assert.deepEqual(h.patch.hashtags.list, ["#communicationBtob"]); assert.match(h.note, /Vérifiez/);
});

test("emojis : selon le réglage, la même remarque est un conflit, redondante ou neutre", () => {
  assert.equal(d("Pas d'emojis").decision, "redundant");
  assert.equal(d("Pas d'emojis", P({ emoji: { policy: "moderate" } })).decision, "conflict");
  assert.equal(d("Ajoute quelques emojis", P({ emoji: { policy: "moderate" } })).decision, "redundant");
  assert.equal(d("Les emojis, c'est un sujet que j'aime").decision, "neutral");
});

test("posture : même personne redondante, autre personne en conflit, négation prudente", () => {
  assert.equal(d("Écris à la première personne du singulier").decision, "redundant");
  assert.equal(d("Écris à la troisième personne").decision, "conflict");
  assert.equal(d("Ne parle jamais à la première personne du pluriel").decision, "neutral", "formulation négative : on ne touche pas");
  assert.equal(d("Écris à la première personne du pluriel", P({ persona: { voice: "nous" } })).decision, "redundant");
});

test("tutoiement : proposé en migration tant qu'il n'est pas réglé, puis redondant ou en conflit", () => {
  const m = d("Tutoie le lecteur");
  assert.equal(m.decision, "migrate"); assert.deepEqual(m.patch, { persona: { address: "tu" } });
  assert.equal(d("Tutoie le lecteur", P({ persona: { voice: "je", address: "tu" } })).decision, "redundant");
  assert.equal(d("Tutoie le lecteur", P({ persona: { voice: "je", address: "vous" } })).decision, "conflict");
  assert.deepEqual(d("Ne tutoie jamais").patch, { persona: { address: "vous" } });
});

test("hashtags : liste fermée, mode aucun, migration vers la charte", () => {
  const closed = P({ hashtags: { mode: "closedList", list: ["#Acme"], max: 2 } });
  assert.equal(d("Termine par #Acme", closed).decision, "redundant");
  const add = d("Ajoute #B2B", closed);
  assert.equal(add.decision, "migrate"); assert.deepEqual(add.patch.hashtags.list, ["#Acme", "#B2B"]);
  assert.equal(d("Ajoute #B2B", P({ hashtags: { mode: "none" } })).decision, "conflict");
  assert.equal(d("Pas de hashtags", P({ hashtags: { mode: "none" } })).decision, "redundant");
  assert.equal(d("Pas de hashtags", P({ hashtags: { mode: "free", max: 3 } })).decision, "conflict");
  const free = d("Ajoute #B2B");
  assert.equal(free.decision, "migrate"); assert.equal(free.patch.hashtags.mode, "closedList"); assert.match(free.note, /liste fermée/);
});

test("chute, longueur, graphies, sourcing, température", () => {
  assert.equal(d("Termine par une question", P({ closing: { style: "conclusiveStatement" } })).decision, "conflict");
  assert.equal(d("Termine par une question").decision, "redundant");
  assert.deepEqual(d("Maximum 1200 caractères").patch, { length: { defaultMaxChars: 1200 } });
  assert.equal(d("Maximum 1200 caractères", P({ length: { defaultMaxChars: 900 } })).decision, "conflict");
  const o = d("Écris Vercéa, jamais Vercea");
  assert.equal(o.decision, "migrate"); assert.deepEqual(o.patch.orthography, [{ write: "Vercéa", neverWrite: ["Vercea"] }]);
  assert.equal(d("Écris Vercéa, jamais Vercea", P({ orthography: [{ write: "Vercéa", neverWrite: ["Vercea"] }] })).decision, "redundant");
  assert.equal(d("N'invente aucun chiffre").decision, "migrate");
  assert.equal(d("N'invente aucun chiffre", P({ sourcing: { strict: true } })).decision, "redundant");
  assert.equal(d("Prends un ton plus familier", P({ tone: { warmth: 0 } })).decision, "conflict");
  assert.equal(d("Prends un ton plus familier", P({ tone: { warmth: 3 } })).decision, "neutral");
});

test("sans profil valide ou sans lien avec un réglage : neutre ; patch applicable et valide", () => {
  assert.equal(W.classifyRemark("Ajoute des emojis", null).decision, "neutral");
  assert.equal(W.classifyRemark("Ajoute des emojis", { couleur: 1 }).decision, "neutral");
  assert.equal(d("Parle de mes clients dans l'industrie").decision, "neutral");
  assert.equal(d("").decision, "neutral");
  const m = d("Tutoie le lecteur");
  assert.ok(W.validateWritingProfile(W.applyPatch(W.validateWritingProfile(P()).profile, m.patch)).ok);
});

test("evaluateRemarks et restauration : un réglage modifié libère la remarque suspendue", () => {
  const list = W.evaluateRemarks([{ id: 1, text: "Ajoute des emojis" }, { id: 2, text: "Parle des clients" }], P());
  assert.deepEqual(list.map((r) => r.decision), ["conflict", "neutral"]);
  assert.equal(W.restorable([list[0]], P()).length, 0);
  assert.equal(W.restorable([list[0]], P({ emoji: { policy: "moderate" } })).length, 0, "redondante : reste suspendue");
  const wish = { id: 3, text: "Pas d'emojis" };
  assert.equal(W.restorable([wish], P({ emoji: { policy: "moderate" } })).length, 0, "toujours en conflit");
  assert.equal(W.restorable([{ id: 4, text: "Tutoie le lecteur" }], P({ persona: { voice: "je", address: "tu" } })).length, 0);
  assert.equal(W.restorable([{ id: 5, text: "Ajoute des emojis" }], null).length, 1, "plus de profil : tout est restauré");
});

test("style déduit : lignes en conflit omises du bloc compilé, conservées dans le profil, section P3 après les règles P1", () => {
  const profile = { emoji: { policy: "none" }, freeNotes: "Phrases courtes.\nAjoute des emojis.\nPas d'emojis.\nOuvre par une anecdote." };
  const out = W.compileStyleNotes(profile);
  assert.ok(out.indexOf(W.BLOCK_START) < out.indexOf(W.FREE_START));
  const free = out.slice(out.indexOf(W.FREE_START));
  assert.match(free, /Phrases courtes\./); assert.match(free, /Ouvre par une anecdote\./);
  assert.ok(!/Ajoute des emojis|Pas d'emojis/.test(free), "conflit et redondance omis");
  assert.equal(W.publicStyleNotes(out, { freeNotes: profile.freeNotes }), profile.freeNotes, "l'interface relit le texte complet depuis le profil");
});

test("gabarit hiérarchisé : P1 > P2 > P3 énoncé avant les règles, marqueurs conservés, taille bornée", () => {
  const block = W.compileWritingProfile({ persona: { voice: "je", address: "vous" }, sourcing: { strict: true } });
  assert.ok(block.startsWith(W.BLOCK_START) && block.endsWith(W.BLOCK_END));
  const iP1 = block.indexOf("P1 ·"), iP2 = block.indexOf("P2 ·"), iP3 = block.indexOf("P3 ·"), iRules = block.indexOf("RÈGLES P1 :");
  assert.ok(iP1 > 0 && iP1 < iP2 && iP2 < iP3 && iP3 < iRules);
  assert.match(block, /remarques de l'auteur et les exemples de posts qui suivent/);
  assert.match(block, /Vouvoie le lecteur/);
  assert.ok(block.length <= W.MAX_COMPILED_CHARS);
});

test("posture : la partie négative d'une phrase positive ne la rend pas neutre", () => {
  const line = "Écris à la première personne du pluriel (nous) pour incarner la marque Wharf, jamais à la première personne du singulier.";
  assert.equal(d(line).decision, "conflict"); // réglage « je »
  assert.equal(d(line, P({ persona: { voice: "nous" } })).decision, "redundant");
  assert.equal(d("N'écris jamais « je ».").decision, "neutral"); // négation seule : prudence
  assert.equal(d("Ne parle pas au nous, écris à la première personne du singulier", P({ persona: { voice: "nous" } })).decision, "conflict");
  const f = W.filterFreeNotes(`${line}\nOuvre par un chiffre.`, P());
  assert.equal(f.dropped.length, 1);
  assert.equal(f.text, "Ouvre par un chiffre.");
});
