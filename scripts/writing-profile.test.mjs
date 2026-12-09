import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as W from "../lib/writingProfile/index.js";

const ok = (raw) => { const v = W.validateWritingProfile(raw); assert.ok(v.ok, v.errors.join(" ; ")); return v.profile; };
const ko = (raw, re) => { const v = W.validateWritingProfile(raw); assert.equal(v.ok, false); assert.match(v.errors.join(" | "), re); };
const NBSP = " ";

// ── Validation ───────────────────────────────────────────────────────────────
test("profil vide : toutes les valeurs par défaut, sans aucune contrainte exotique", () => {
  const p = ok({});
  assert.equal(p.tone.warmth, 2); assert.equal(p.persona.voice, "je"); assert.equal(p.emoji.policy, "none");
  assert.equal(p.typography.allowEmDash, false, "le tiret cadratin est interdit par défaut");
  assert.equal(p.sourcing.strict, false); assert.equal(p.hashtags.max, 3); assert.equal(p.closing.style, "reflectiveQuestion");
});

test("validation : tout champ inconnu ou hors limite est refusé, jamais corrigé en silence", () => {
  ko({ couleur: "rouge" }, /couleur : champ inconnu/);
  ko({ tone: { warmth: 5 } }, /tone\.warmth/);
  ko({ tone: { warmth: 1.5 } }, /tone\.warmth/);
  ko({ tone: { chaleur: 1 } }, /tone\.chaleur : champ inconnu/);
  ko({ language: "klingon" }, /language/);
  ko({ emoji: { policy: "beaucoup" } }, /emoji\.policy/);
  ko({ hashtags: { max: 11 } }, /hashtags\.max/);
  ko({ freeNotes: "x".repeat(3001) }, /freeNotes/);
  ko("texte", /objet/);
});

test("validation : règles croisées (troisième personne, liste fermée, renvoi vers une ressource)", () => {
  ko({ persona: { voice: "tierce" } }, /entityName/);
  ok({ persona: { voice: "tierce", entityName: "CANTEVEL Conseil" } });
  ko({ hashtags: { mode: "closedList" } }, /hashtags\.list/);
  ko({ closing: { style: "resourcePointer" } }, /resourceLabel/);
  ok({ closing: { style: "resourcePointer", resourceLabel: "notre guide, en commentaire" } });
});

test("validation : hashtags (forme, casse unique) et graphies imposées", () => {
  ko({ hashtags: { list: ["B2B"] } }, /hashtags\.list/);
  ko({ hashtags: { list: ["#a b"] } }, /hashtags\.list/);
  ko({ hashtags: { list: ["#B2B", "#b2b"] } }, /deux casses/);
  assert.deepEqual(ok({ hashtags: { list: ["#B2B", "#B2B"] } }).hashtags.list, ["#B2B"], "doublon exact fusionné");
  ko({ orthography: [{ write: "B2B", neverWrite: [] }] }, /neverWrite/);
  ko({ orthography: [{ write: "B2B", neverWrite: ["B2B"] }] }, /graphie différente/);
  ko({ orthography: [{ write: "", neverWrite: ["x"] }] }, /write/);
  assert.deepEqual(ok({ orthography: [{ write: "B2B", neverWrite: ["BtoB", "B to B", "BtoB"] }] }).orthography[0].neverWrite, ["BtoB", "B to B"]);
});

test("validation : verrous d'héritage sur des chemins connus seulement", () => {
  ok({ inheritance: { locks: { orthography: "locked", "hashtags.max": "suggested" } } });
  ko({ inheritance: { locks: { "hashtags.inconnu": "locked" } } }, /chemin de champ inconnu/);
  ko({ inheritance: { locks: { inheritance: "locked" } } }, /chemin de champ inconnu/);
  ko({ inheritance: { locks: { tone: "bloqué" } } }, /état parmi/);
  ko({ inheritance: { overrides: ["nimporte.quoi"] } }, /chemins/);
});

test("le fichier de schéma publié suit les constantes du code", () => {
  const s = JSON.parse(fs.readFileSync(new URL("../docs/writing-profile/writing-profile.schema.json", import.meta.url), "utf8"));
  const P = s.properties;
  assert.deepEqual(P.language.enum, W.LANGUAGES);
  assert.deepEqual(P.persona.properties.voice.enum, W.VOICES);
  assert.deepEqual(P.persona.properties.address.enum, W.ADDRESSES);
  assert.deepEqual(P.emoji.properties.policy.enum, W.EMOJI_POLICIES);
  assert.deepEqual(P.hashtags.properties.mode.enum, W.HASHTAG_MODES);
  assert.deepEqual(P.closing.properties.style.enum, W.CLOSING_STYLES);
  assert.deepEqual(P.inheritance.properties.locks.additionalProperties.enum, W.LOCK_STATES);
  assert.equal(P.schemaVersion.const, W.SCHEMA_VERSION);
  assert.deepEqual(Object.keys(P).sort(), ["schemaVersion", "language", "tone", "persona", "emoji", "typography", "orthography", "hashtags", "closing", "sourcing", "length", "bannedPhrases", "freeNotes", "vocabulary", "inheritance"].sort());
});

// ── Compilation ──────────────────────────────────────────────────────────────
test("compilation : déterministe, entourée de marqueurs, sans consigne floue", () => {
  const a = W.compileWritingProfile({}), b = W.compileWritingProfile({});
  assert.equal(a, b);
  assert.ok(a.startsWith(W.BLOCK_START) && a.endsWith(W.BLOCK_END));
  assert.doesNotMatch(a, /\b(essaie|essayez|si possible|de préférence|plutôt|autant que possible|évite de)\b/i, "aucune formule qui laisse le choix au modèle");
});

test("compilation : chaque cran de température produit une consigne mesurable et distincte", () => {
  const blocs = [0, 1, 2, 3, 4].map((warmth) => W.compileWritingProfile({ tone: { warmth } }));
  assert.equal(new Set(blocs).size, 5);
  assert.match(blocs[0], /15 à 25 mots/); assert.match(blocs[0], /Aucune anecdote personnelle/);
  assert.match(blocs[4], /conversationnel/); assert.match(blocs[3], /Phrases courtes/);
  blocs.forEach((b, i) => assert.match(b, new RegExp(`\\(${i}/4\\)`)));
});

test("compilation : posture, emojis, chute", () => {
  assert.match(W.compileWritingProfile({ persona: { voice: "je" } }), /première personne du singulier[\s\S]*jamais « nous »/);
  assert.match(W.compileWritingProfile({ persona: { voice: "nous", entityName: "Wharf" } }), /pluriel, au nom de Wharf[\s\S]*jamais « je »/);
  // la posture explicite prime sur le bloc « OÙ CE POST SERA PUBLIÉ » du moteur ; « je » (défaut) ne le surcharge pas
  assert.match(W.compileWritingProfile({ persona: { voice: "nous", entityName: "Wharf" } }), /prime sur toute consigne « OÙ CE POST SERA PUBLIÉ »/);
  assert.match(W.compileWritingProfile({ persona: { voice: "tierce", entityName: "Wharf" } }), /prime sur toute consigne « OÙ CE POST SERA PUBLIÉ »/);
  assert.doesNotMatch(W.compileWritingProfile({ persona: { voice: "je" } }), /prime sur toute consigne/); // « je » cède à la voix de la marque sur une page entreprise
  assert.doesNotMatch(W.compileWritingProfile({}), /prime sur toute consigne/);
  assert.match(W.compileWritingProfile({ persona: { voice: "tierce", entityName: "CANTEVEL Conseil" } }), /troisième personne, en nommant CANTEVEL Conseil/);
  assert.match(W.compileWritingProfile({ emoji: { policy: "none" } }), /Aucun emoji, aucun pictogramme/);
  assert.match(W.compileWritingProfile({ emoji: { policy: "symbols" } }), /Seuls ces symboles sont autorisés : → •/);
  assert.match(W.compileWritingProfile({ emoji: { policy: "moderate", maxPerPost: 1 } }), /1 emoji au maximum/);
  assert.match(W.compileWritingProfile({ closing: { style: "conclusiveStatement" } }), /AUCUNE question/);
  assert.match(W.compileWritingProfile({ closing: { style: "reflectiveQuestion" } }), /UNE question ouverte/);
  assert.match(W.compileWritingProfile({ closing: { style: "resourcePointer", resourceLabel: "notre guide" } }), /renvoi vers : notre guide[\s\S]*aucune adresse/i);
});

test("compilation : typographie (tiret cadratin interdit par défaut, typographie française seulement en français)", () => {
  assert.match(W.compileWritingProfile({}), /JAMAIS le tiret cadratin/);
  assert.match(W.compileWritingProfile({ typography: { allowEmDash: true } }), /tiret cadratin \(—\) est autorisé/);
  assert.match(W.compileWritingProfile({ typography: { frenchStrict: true } }), /Espace insécable avant : ; ! \?/);
  assert.doesNotMatch(W.compileWritingProfile({ language: "en", typography: { frenchStrict: true } }), /insécable/);
  assert.doesNotMatch(W.compileWritingProfile({}), /insécable/);
});

test("compilation : graphies, hashtags, sourcing strict, expressions interdites, longueur", () => {
  const b = W.compileWritingProfile({ orthography: [{ write: "B2B", neverWrite: ["BtoB", "B to B"] }], hashtags: { mode: "closedList", list: ["#DesignNarratif", "#B2B"], max: 2 }, sourcing: { strict: true }, bannedPhrases: ["game-changer"], length: { defaultMaxChars: 1200 } });
  assert.match(b, /Écris « B2B ». N'écris jamais : « BtoB », « B to B »/);
  assert.match(b, /0 à 2 hashtags UNIQUEMENT dans cette liste, avec cette casse exacte : #DesignNarratif #B2B/);
  assert.match(b, /Sourcing strict \(priorité absolue\)/); assert.match(b, /même connues du grand public/);
  assert.match(b, /Expressions interdites : « game-changer »/); assert.match(b, /1200 caractères au maximum/);
  const defaut = W.compileWritingProfile({});
  assert.doesNotMatch(defaut, /Sourcing strict/); assert.doesNotMatch(defaut, /Graphies imposées/);
  assert.match(W.compileWritingProfile({ hashtags: { mode: "none" } }), /Aucun hashtag/);
  assert.match(W.compileWritingProfile({ hashtags: { max: 0 } }), /Aucun hashtag/);
});

test("compilation : les interdits d'écriture automatique sont toujours présents", () => {
  const b = W.compileWritingProfile({ tone: { warmth: 4 }, emoji: { policy: "moderate" } });
  for (const re of [/Ce n'est pas X, c'est Y/, /Dans un monde où/, /game-changer/, /En conclusion/, /n'importe quelle autre entreprise/]) assert.match(b, re);
});

test("compilation : un profil invalide ou des règles trop longues sont refusés", () => {
  assert.throws(() => W.compileWritingProfile({ tone: { warmth: 9 } }), /invalide/);
  const gros = { orthography: Array.from({ length: 50 }, (_, i) => ({ write: `Terme${i}${"x".repeat(40)}`, neverWrite: Array.from({ length: 10 }, (_, j) => `Mauvaise${i}${j}${"y".repeat(40)}`) })) };
  assert.throws(() => W.compileWritingProfile(gros), /trop longues/);
});

test("styleNotes : consignes libres puis bloc généré, régénérable sans perte", () => {
  const profil = { freeNotes: "Tutoiement interdit.", tone: { warmth: 3 } };
  const notes = W.compileStyleNotes(profil);
  assert.ok(notes.startsWith(W.BLOCK_START) && notes.includes(W.FREE_START + "\nTutoiement interdit.\n" + W.FREE_END), "règles P1 d'abord, style déduit P3 ensuite");
  assert.equal(W.extractFreeNotes(notes), "Tutoiement interdit.");
  assert.equal(W.compileStyleNotes({ ...profil, freeNotes: W.extractFreeNotes(notes) }), notes, "idempotent");
  assert.equal(W.extractFreeNotes("Juste du texte libre."), "Juste du texte libre.");
  assert.equal(W.extractFreeNotes(W.compileStyleNotes({})), "");
});

// ── Post-traitement ──────────────────────────────────────────────────────────
const run = (text, profil = {}) => W.applyWritingRules(text, profil);

test("emojis : aucun, symboles sobres, plafond modéré", () => {
  assert.equal(run("Bravo 🚀 à tous ✔ et 👩‍💻 merci", { emoji: { policy: "none" } }).text, "Bravo à tous et merci");
  assert.equal(run("A → B • C 🚀 ✔", { emoji: { policy: "symbols" } }).text, "A → B • C");
  assert.equal(run("A → B", { emoji: { policy: "none" } }).text, "A → B", "une flèche n'est pas un emoji");
  assert.equal(run("1 🚀 2 🎯 3 🔥", { emoji: { policy: "moderate", maxPerPost: 2 } }).text, "1 🚀 2 🎯 3");
  assert.equal(run("1 🚀", { emoji: { policy: "moderate", maxPerPost: 2 } }).changes.length, 0);
});

test("tirets : cadratin remplacé par défaut, conservé si autorisé, plage de dates préservée", () => {
  assert.equal(run("Le fond — et la forme — comptent.").text, "Le fond, et la forme, comptent.");
  assert.equal(run("Entre 2020–2024, rien.").text, "Entre 2020–2024, rien.");
  assert.equal(run("Un mot – un autre.").text, "Un mot, un autre.");
  assert.equal(run("— Bonjour\n— Salut").text, "Bonjour\nSalut");
  assert.equal(run("Le fond — et la forme.", { typography: { allowEmDash: true } }).text, "Le fond — et la forme.");
});

test("graphies imposées : mots entiers, sensibles à la casse ou non", () => {
  const p = { orthography: [{ write: "B2B", neverWrite: ["BtoB", "B to B"] }, { write: "Vercéa", neverWrite: ["vercea"], caseSensitive: false }] };
  assert.equal(run("Le BtoB et le B to B, pas le BtoBx ni xBtoB.", p).text, "Le B2B et le B2B, pas le BtoBx ni xBtoB.");
  assert.equal(run("Avec VERCEA et vercea.", p).text, "Avec Vercéa et Vercéa.");
  assert.equal(run("Le btob reste.", p).text, "Le btob reste.", "sensible à la casse par défaut");
});

test("hashtags : liste fermée, casse verrouillée, doublons, plafond", () => {
  const p = { hashtags: { mode: "closedList", list: ["#DesignNarratif", "#B2B"], max: 2 } };
  assert.equal(run("Texte.\n\n#designnarratif #Autre #b2b #DESIGNNARRATIF", p).text, "Texte.\n\n#DesignNarratif #B2B");
  assert.equal(run("Texte.\n\n#B2B #DesignNarratif", { hashtags: { ...p.hashtags, max: 1 } }).text, "Texte.\n\n#B2B");
  assert.equal(run("Texte #un #deux #trois #quatre", { hashtags: { mode: "free", max: 2 } }).text, "Texte #un #deux");
  assert.equal(run("Texte.\n\n#un #deux", { hashtags: { mode: "none" } }).text, "Texte.");
  assert.equal(run("Texte.\n\n#un", { hashtags: { max: 0 } }).text, "Texte.");
  assert.equal(run("Tarif &#39; et mot#interne", { hashtags: { mode: "none" } }).text, "Tarif &#39; et mot#interne", "dièse sans hashtag conservé");
});

test("typographie française : guillemets, insécables, points de suspension ; adresses et heures intactes", () => {
  const p = { language: "fr", typography: { frenchStrict: true } };
  const { text } = run('Il a dit "oui" : vraiment ? Oui ! Voir https://ex.com/a?b=1:2 à 12:30...', p);
  assert.equal(text, `Il a dit «${NBSP}oui${NBSP}»${NBSP}: vraiment${NBSP}? Oui${NBSP}! Voir https://ex.com/a?b=1:2 à 12:30…`);
  assert.equal(run("« bonjour »", p).text, `«${NBSP}bonjour${NBSP}»`);
  const deux = run("Alors ? Oui !", p).text;
  assert.equal(run(deux, p).text, deux, "idempotent");
  assert.equal(run("Alors ?!", p).text, `Alors${NBSP}?!`);
  assert.equal(run("Really ? Yes !", { language: "en", typography: { frenchStrict: true } }).text, "Really ? Yes !", "ni en anglais");
  assert.equal(run("Alors ?", { language: "fr" }).text, "Alors ?", "ni sans l'option");
});

test("écarts signalés : chute, expressions interdites, longueur", () => {
  const v = (text, p) => W.applyWritingRules(text, p).violations.map((x) => x.rule);
  assert.deepEqual(v("Un propos. Et vous ?", { closing: { style: "reflectiveQuestion" } }), []);
  assert.deepEqual(v("Un propos net.", { closing: { style: "reflectiveQuestion" } }), ["chute"]);
  assert.deepEqual(v("Un propos. Et vous ?\n\n#B2B", { closing: { style: "reflectiveQuestion" } }), [], "la ligne de hashtags n'est pas la chute");
  assert.deepEqual(v("Un propos net.", { closing: { style: "conclusiveStatement" } }), []);
  assert.deepEqual(v("Pourquoi ? Parce que.", { closing: { style: "conclusiveStatement" } }), ["chute"]);
  assert.deepEqual(v("Un vrai Game-Changer.", { closing: { style: "conclusiveStatement" }, bannedPhrases: ["game-changer"] }), ["expression interdite"]);
  assert.deepEqual(v("x".repeat(400), { closing: { style: "conclusiveStatement" }, length: { defaultMaxChars: 300 } }), ["longueur"]);
});

test("post-traitement : le profil par défaut ne touche pas un texte propre, un profil invalide est refusé", () => {
  const propre = "Un texte propre.\n\nDeux paragraphes, sans rien d'inhabituel. Qu'en pensez-vous ?";
  const r = run(propre);
  assert.equal(r.text, propre); assert.deepEqual(r.changes, []); assert.deepEqual(r.violations, []);
  assert.throws(() => run("x", { emoji: { policy: "?" } }), /invalide/);
});

test("post-traitement : toutes les règles ensemble, avec le compte des corrections", () => {
  const p = { language: "fr", emoji: { policy: "none" }, typography: { frenchStrict: true }, orthography: [{ write: "B2B", neverWrite: ["BtoB"] }], hashtags: { mode: "closedList", list: ["#B2B"], max: 1 }, closing: { style: "reflectiveQuestion" } };
  const r = run("Le BtoB, c'est — vraiment — simple... \"Oui\" : on y va ! 🚀 Et vous ?\n\n#b2b #Autre", p);
  assert.equal(r.text, `Le B2B, c'est, vraiment, simple… «${NBSP}Oui${NBSP}»${NBSP}: on y va${NBSP}! Et vous${NBSP}?\n\n#B2B`);
  assert.deepEqual(r.changes.map((c) => c.rule).sort(), ["emoji", "graphies imposées", "hashtags", "tiret cadratin", "typographie française"]);
  assert.deepEqual(r.violations, []);
});

// ── Héritage ─────────────────────────────────────────────────────────────────
const NORM = (raw) => W.validateWritingProfile(raw).profile; // valeurs par défaut ajoutées (ex. caseSensitive)
const MASTER = {
  id: "tpl_1", version: 3,
  profile: { orthography: [{ write: "B2B", neverWrite: ["BtoB"] }], hashtags: { mode: "closedList", list: ["#B2B"], max: 2 }, tone: { warmth: 1 }, emoji: { policy: "none" } },
  locks: { orthography: "locked", "hashtags.max": "locked", hashtags: "suggested", tone: "suggested" },
};

test("héritage : l'état d'un champ vient du verrou le plus précis, sinon de sa section", () => {
  assert.equal(W.lockState(MASTER.locks, "orthography"), "locked");
  assert.equal(W.lockState(MASTER.locks, "hashtags.max"), "locked");
  assert.equal(W.lockState(MASTER.locks, "hashtags.list"), "suggested");
  assert.equal(W.lockState(MASTER.locks, "closing.style"), "free");
  assert.equal(W.canEdit(MASTER.locks, "orthography.write"), false, "section verrouillée : ses champs aussi");
  assert.equal(W.canEdit(MASTER.locks, "hashtags.list"), true);
});

test("héritage : le nouvel espace copie le maître et garde le lien de traçabilité", () => {
  const c = W.deriveFromMaster(MASTER);
  assert.deepEqual(c.orthography, NORM(MASTER.profile).orthography);
  assert.equal(c.inheritance.templateId, "tpl_1"); assert.equal(c.inheritance.templateVersion, 3);
  assert.deepEqual(c.inheritance.overrides, []);
  c.orthography.push({ write: "X", neverWrite: ["Y"] });
  assert.equal(MASTER.profile.orthography.length, 1, "la copie ne modifie jamais le maître");
  assert.throws(() => W.deriveFromMaster({ profile: { tone: { warmth: 9 } } }), /invalide/);
});

test("héritage : un champ verrouillé reprend toujours la valeur du maître, un champ suggéré surchargé est signalé", () => {
  const client = W.deriveFromMaster(MASTER);
  client.orthography = []; client.hashtags.max = 9; client.tone.warmth = 4; client.hashtags.list = ["#Autre"];
  const eff = W.resolveEffective(MASTER, client);
  assert.deepEqual(eff.orthography, NORM(MASTER.profile).orthography, "verrou respecté malgré une copie modifiée à la main");
  assert.equal(eff.hashtags.max, 2);
  assert.equal(eff.tone.warmth, 4, "suggéré : la valeur du client est conservée");
  assert.deepEqual(eff.inheritance.overrides, ["hashtags", "tone"]);
  assert.ok(W.validateWritingProfile(eff).ok);
});

test("héritage : refus des modifications de champs verrouillés", () => {
  const avant = W.deriveFromMaster(MASTER);
  const apres = JSON.parse(JSON.stringify(avant)); apres.orthography = []; apres.tone.warmth = 3;
  assert.deepEqual(W.lockedChanges(MASTER.locks, avant, apres), ["orthography"]);
  assert.deepEqual(W.lockedChanges(MASTER.locks, avant, avant), []);
});

test("héritage : la propagation d'une nouvelle version suit les verrous et respecte les surcharges", () => {
  const client = W.deriveFromMaster(MASTER);
  client.tone.warmth = 4; // surcharge d'un champ suggéré
  client.inheritance.overrides = ["tone"];
  const v4 = { ...MASTER, version: 4, profile: { ...MASTER.profile, tone: { warmth: 0 }, hashtags: { ...MASTER.profile.hashtags, max: 1, list: ["#B2B", "#Narratif"] }, orthography: [{ write: "B2B", neverWrite: ["BtoB", "B to B"] }] } };
  const r = W.propagate(v4, client);
  assert.deepEqual(r.profile.orthography, NORM(v4.profile).orthography, "verrouillé : suit");
  assert.equal(r.profile.hashtags.max, 1, "verrouillé : suit");
  assert.equal(r.profile.tone.warmth, 4, "surchargé : conservé");
  assert.ok(r.kept.includes("tone")); assert.ok(r.applied.includes("orthography")); assert.ok(r.applied.includes("hashtags.max"));
  assert.equal(r.profile.inheritance.templateVersion, 4);
  const intact = W.deriveFromMaster(MASTER);
  assert.equal(W.propagate(v4, intact).profile.tone.warmth, 0, "suggéré non surchargé : suit");
  assert.equal(client.tone.warmth, 4, "l'entrée n'est pas modifiée");
});

test("de bout en bout : un client hérite des graphies de l'agence, le prompt et le post-traitement les appliquent", () => {
  const eff = W.resolveEffective(MASTER, W.deriveFromMaster(MASTER));
  assert.match(W.compileWritingProfile(eff), /N'écris jamais : « BtoB »/);
  assert.equal(W.applyWritingRules("Le BtoB avance.", eff).text, "Le B2B avance.");
});

test("notes libres : un style déduit de 2 500 caractères s'enregistre (même plafond que l'import, 3 000)", () => {
  const free = "Ligne de style déduit. ".repeat(110).trim(); // ~2 500
  assert.ok(free.length > 1500 && free.length < 3000);
  const r = W.validateWritingProfile({ freeNotes: free });
  assert.equal(r.ok, true);
  assert.ok(W.compileStyleNotes(r.profile).includes(free.slice(0, 50)));
  assert.equal(W.validateWritingProfile({ freeNotes: "x".repeat(3001) }).ok, false);
});
