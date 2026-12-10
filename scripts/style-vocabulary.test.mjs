// Vocabulaire repéré dans les anciens posts : comptage par le code (répétition = style), stockage, compilation. Lancer : node --test scripts/style-vocabulary.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { extractVocabulary } from "../lib/styleVocabulary.js";
import * as W from "../lib/writingProfile/index.js";

const POSTS = [
  "Le récit de transition change tout. L'architecture de sens guide la marque. https://x.com #Wharf",
  "Un design narratif solide. Le récit de transition de votre marque compte. Contrat signé hier avec Acme.",
  "Architecture de sens et design narratif : la cohérence prime. Le récit reste central.",
  "La perception de la marque dépend du récit. Design narratif, encore.",
  "Le récit de transition, c'est la base. Architecture de sens obligatoire.",
  "Notre salon de Lyon était génial, merci aux partenaires.",
  "Le récit de transition n'est pas un slogan.",
];
const terms = (r) => r.terms.map((t) => t.term);

test("un terme qui revient dans plusieurs posts est retenu, un terme d'un seul post est ignoré", () => {
  const r = extractVocabulary(POSTS);
  assert.equal(r.insufficient, false);
  assert.ok(terms(r).includes("récit de transition"));
  assert.ok(terms(r).includes("design narratif"));
  assert.ok(terms(r).includes("architecture de sens"));
  for (const once of ["acme", "lyon", "contrat", "partenaires", "salon"]) assert.ok(!terms(r).some((t) => t.includes(once)), once);
  const rt = r.terms.find((t) => t.term === "récit de transition");
  assert.deepEqual([rt.posts, rt.of], [4, 7]); // un post compte une fois, quel que soit le nombre d'occurrences
});

test("ni liens, ni hashtags, ni mots vides seuls ; une expression plus longue absorbe ses fragments", () => {
  const t = terms(extractVocabulary(POSTS));
  assert.ok(!t.some((x) => /https|wharf|x\.com/.test(x)));
  assert.ok(!t.includes("de sens") && !t.includes("architecture de"));
  assert.ok(t.includes("récit")); // revient dans 6 posts : plus répandu que l'expression qui le contient
});

test("trop peu de posts : aucune fréquence n'est fiable", () => {
  assert.deepEqual(extractVocabulary(POSTS.slice(0, 3)), { of: 3, terms: [], insufficient: true });
  assert.deepEqual(extractVocabulary([]), { of: 0, terms: [], insufficient: true });
});

test("30 termes au plus, du plus répandu au moins répandu", () => {
  const many = Array.from({ length: 10 }, (_, i) => Array.from({ length: 60 }, (_, j) => `motclé${String.fromCharCode(97 + (j % 26))}${String.fromCharCode(97 + Math.floor(j / 26))}x`).join(" ") + ` fin${i}`);
  const r = extractVocabulary(many);
  assert.ok(r.terms.length <= 30);
  for (let i = 1; i < r.terms.length; i++) assert.ok(r.terms[i - 1].posts >= r.terms[i].posts);
});

test("schéma : vocabulaire validé (30 termes, doublons fusionnés, une chaîne = ajout manuel)", () => {
  const v = W.validateWritingProfile({ vocabulary: [{ term: "récit", posts: 6, of: 7 }, "Récit", "design  narratif"] });
  assert.equal(v.ok, true);
  assert.deepEqual(v.profile.vocabulary, [{ term: "récit", posts: 6, of: 7 }, { term: "design narratif", manual: true }]);
  assert.equal(W.validateWritingProfile({ vocabulary: Array.from({ length: 31 }, (_, i) => `terme${i}`) }).ok, false);
  assert.equal(W.validateWritingProfile({ vocabulary: [{ term: "x".repeat(61) }] }).ok, false);
  assert.deepEqual(W.validateWritingProfile({}).profile.vocabulary, []);
});

test("compilation : section priorité 3 après le bloc ; un terme interdit n'y figure pas ; rien sans vocabulaire", () => {
  const profile = { bannedPhrases: ["synergie"], vocabulary: [{ term: "récit de transition" }, { term: "synergie" }] };
  const out = W.compileStyleNotes(profile);
  assert.ok(out.indexOf(W.BLOCK_END) < out.indexOf(W.VOCAB_START));
  assert.match(out, /« récit de transition »/);
  assert.ok(!out.slice(out.indexOf(W.VOCAB_START)).includes("synergie"));
  assert.match(out, /Jamais en bourrage/);
  assert.ok(!W.compileStyleNotes({}).includes(W.VOCAB_START));
  // les notes libres restent lisibles à côté du vocabulaire
  assert.equal(W.extractFreeNotes(W.compileStyleNotes({ ...profile, freeNotes: "Phrases courtes." })), "Phrases courtes.");
  assert.equal(W.extractFreeNotes(out), "");
});

test("withVocabulary : une nouvelle analyse remplace les termes détectés et garde les ajouts manuels", () => {
  const p0 = W.validateWritingProfile({ vocabulary: [{ term: "ancien", posts: 3, of: 5 }, "mon mot"] }).profile;
  const cur = { styleNotes: W.compileStyleNotes(p0), writingProfile: p0 };
  const r = W.withVocabulary(cur, [{ term: "récit", posts: 6, of: 7 }]);
  assert.deepEqual(r.writingProfile.vocabulary.map((x) => x.term), ["récit", "mon mot"]);
  assert.match(r.styleNotes, /« récit », « mon mot »/);
  const set = W.withVocabulary(cur, ["seul"], { mode: "set" });
  assert.deepEqual(set.writingProfile.vocabulary.map((x) => x.term), ["seul"]);
});

test("sans profil de rédaction : aucun profil n'est créé, le vocabulaire rejoint les notes libres", () => {
  const r = W.withVocabulary({ styleNotes: "Ma note.", writingProfile: null }, [{ term: "récit", posts: 6, of: 7 }, { term: "design narratif", posts: 3, of: 7 }]);
  assert.equal(r.writingProfile, undefined);
  assert.match(r.styleNotes, /^Ma note\.\nMots et expressions qui reviennent dans mes posts, à employer naturellement : récit, design narratif\.$/);
  assert.deepEqual(W.withVocabulary({ styleNotes: "x", writingProfile: null }, []), {});
});

test("enregistrer les réglages ne vide pas le vocabulaire ; le maître d'agence ne l'hérite ni ne l'efface", () => {
  const p0 = W.validateWritingProfile({ vocabulary: [{ term: "récit", posts: 6, of: 7 }] }).profile;
  const cur = { styleNotes: W.compileStyleNotes(p0), writingProfile: p0 };
  const r = W.withWritingProfile(cur, { tone: { warmth: 3 } });
  assert.deepEqual(r.writingProfile.vocabulary, p0.vocabulary);
  assert.match(r.styleNotes, /« récit »/);
  const m = W.normalizeMaster({ profile: { tone: { warmth: 1 }, vocabulary: ["x"] }, locks: {} });
  assert.equal(m.ok, true);
  assert.equal("vocabulary" in m.master.profile, false);
  assert.equal("vocabulary" in W.deriveClientProfile({ id: "a", version: 1, profile: m.master.profile, locks: {} }), false);
});

test("câblage : l'analyse compte le vocabulaire dans le code, l'import l'enregistre, l'IA ne rédige plus de consignes", () => {
  const analyze = fs.readFileSync(new URL("../app/api/profile/import-posts/analyze/route.js", import.meta.url), "utf8");
  assert.match(analyze, /extractVocabulary\(posts\.map/);
  const imp = fs.readFileSync(new URL("../app/api/profile/import-posts/route.js", import.meta.url), "utf8");
  assert.match(imp, /withVocabulary\(base, items\)/);
  const prompt = fs.readFileSync(new URL("../lib/styleAnalysis.js", import.meta.url), "utf8");
  assert.ok(!/"styleNotes"/.test(prompt), "l'IA ne rédige plus de consignes de style : thèmes, langue et posts types seulement");
  assert.ok(fs.existsSync(new URL("../app/api/profile/vocabulary/route.js", import.meta.url)));
});

test("carte « Ma voix, partout » : résumé des réglages et du vocabulaire, jamais le texte brut du style déduit", () => {
  assert.deepEqual(W.voiceSummary(null), { hasProfile: false, rows: [], vocabulary: [] });
  const p = W.validateWritingProfile({ tone: { warmth: 3 }, persona: { voice: "nous", entityName: "Wharf", address: "vous" }, emoji: { policy: "symbols" }, hashtags: { mode: "closedList", list: ["#Wharf", "#Récit"] }, closing: { style: "conclusiveStatement" }, vocabulary: [{ term: "récit" }, "design narratif"], freeNotes: "Ne jamais utiliser —" }).profile;
  const s = W.voiceSummary(p);
  assert.deepEqual(Object.fromEntries(s.rows.map((r) => [r.k, r.v])), { Température: "Direct", "Qui parle": "Nous, vouvoiement", Emojis: "Symboles seulement", Hashtags: "Liste fermée (2)", Chute: "Affirmation nette" });
  assert.deepEqual(s.vocabulary, ["récit", "design narratif"]);
  assert.ok(!JSON.stringify(s).includes("Ne jamais utiliser"));
  assert.equal(W.voiceSummary({ hashtags: { mode: "none" } }).rows.find((r) => r.k === "Hashtags").v, "Aucun");
  const page = fs.readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");
  const card = page.slice(page.indexOf('data-testid="profile-card-voice"'), page.indexOf('data-testid="profile-card-goals"'));
  assert.match(card, /voiceSummary\(f\.writingProfile\)/);
  assert.ok(!/f\.styleNotes/.test(card), "la carte ne montre plus le texte brut");
  assert.match(card, /edit\("voice"\)/); assert.match(card, /edit\("vocabulary"\)/);
  assert.ok(!/setPopin\("voice"\)/.test(page));
});

test("import : avec un profil de rédaction, l'ancien style déduit n'est vidé que si un vocabulaire est importé", () => {
  const imp = fs.readFileSync(new URL("../app/api/profile/import-posts/route.js", import.meta.url), "utf8");
  assert.match(imp, /if \(!added && hasVocabulary && user\.writingProfile\) Object\.assign\(data, withFreeNotes\(user, ""\)\)/);
  const p0 = W.validateWritingProfile({ freeNotes: "Écris au nous, jamais je." }).profile;
  const cleared = W.withFreeNotes({ styleNotes: W.compileStyleNotes(p0), writingProfile: p0 }, "");
  assert.equal(cleared.writingProfile.freeNotes, "");
  assert.ok(!cleared.styleNotes.includes("Écris au nous"));
});

test("withVocabulary sans profil : un nouvel import remplace la ligne de vocabulaire, sans doublon ni perte des notes", () => {
  let u = { styleNotes: "Ma note.", writingProfile: null };
  for (const t of ["récit", "design narratif"]) u = { ...u, ...W.withVocabulary(u, [{ term: t, posts: 4, of: 10 }]) };
  const lines = u.styleNotes.split("\n");
  assert.equal(lines[0], "Ma note.");
  assert.equal(lines.filter((l) => l.startsWith("Mots et expressions")).length, 1);
  assert.match(u.styleNotes, /design narratif/);
  assert.doesNotMatch(u.styleNotes, /récit/);
});
