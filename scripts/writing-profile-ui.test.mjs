// Interface du profil de rédaction : branchement et garde-fous, sans navigateur (le comportement des clics est vérifié en navigateur : voir PR).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const panel = fs.readFileSync("components/app/WritingProfilePanel.js", "utf8");
const page = fs.readFileSync("app/app/page.js", "utf8");
const view = page.slice(page.indexOf("function ProfileView("));
const wizard = page.slice(page.indexOf("function OnboardingWizard("), page.indexOf("function ProfileView("));

test("édition du profil : le panneau complet remplace le champ libre et les pastilles de ton ; un seul bouton enregistre tout", () => {
  const voice = view.slice(view.indexOf('stage.id === "voice"'), view.indexOf("{/* 4 · Vos sources */}"));
  assert.match(voice, /<WritingProfilePanel [^>]*form=\{wpForm\} onFormChange=\{onWpChange\}/);
  assert.ok(!/Mon mode d'écriture/.test(voice) && !/Ton par défaut/.test(voice) && !/TONES\.map/.test(voice), "ni champ libre ni pastilles de ton");
  assert.ok(!/Enregistrer ces réglages/.test(panel), "plus de bouton intermédiaire");
  assert.match(view, /\.\.\.wpExtra,/);
  assert.match(view, /wpReset\) wpExtra = \{ writingProfile: null \}/);
  assert.match(view, /else if \(wpDirty\)/, "le profil de rédaction n'est envoyé que s'il a été touché");
});

test("onboarding : seulement l'essentiel (import, langue, niveau 1, longueur) ; ni thèmes, ni texte libre, ni pastilles de ton", () => {
  const voice = wizard.slice(wizard.indexOf('kind === "voice" && ('), wizard.indexOf("{/* Navigation */}"));
  assert.match(voice, /<WritingProfilePanel [^>]*essential variant="wizard"/);
  assert.match(voice, /ImportPostsPanel/); assert.match(voice, /Langue de rédaction/); assert.match(voice, /Longueur par défaut/);
  assert.ok(!/Thématiques|Mon mode|Son mode|Ton par défaut|TONES/.test(voice));
  assert.match(wizard, /return save\(false, kind === "voice" \? writingExtra\(\) : null\)/);
  assert.match(panel, /\{!essential && <>/, "niveaux 2 et 3 masqués à l'inscription");
});

test("édition : règles apprises avec badges et migration ; le style déduit n'est plus affiché", () => {
  const voice = view.slice(view.indexOf('stage.id === "voice"'), view.indexOf("{/* 3b · Votre vocabulaire */}"));
  const vocab = view.slice(view.indexOf('stage.id === "vocabulary"'), view.indexOf("{/* 4 · Vos sources */}"));
  assert.match(voice, /<RemarksManager [^>]*refreshKey=\{remarksKey\}[^>]*onMigrated=\{onProfileChanged\}/);
  assert.ok(!/field-styleNotes|dropped-notes/.test(vocab) && !/field-styleNotes|dropped-notes/.test(voice), "le style déduit n'est plus affiché");
  assert.match(page, /import SuspendedRemarks from "@\/components\/app\/SuspendedRemarks"/);
  assert.match(page, /\/api\/remarks\/\$\{id\}\/migrate/);
});

test("le ton reste enregistré : déduit de la température (plus de pastilles), et les gestionnaires du panneau sont définis", () => {
  assert.match(page, /tone: toneFromWarmth\(nf\.warmth\)/);
  for (const name of ["set", "setLock", "setRule", "toggle", "saveMaster"]) assert.match(panel, new RegExp(`const ${name} = `), name);
  assert.match(panel, /set\("address"/); assert.match(panel, /Tutoiement/);
});

test("l'import d'analyse ne renvoie jamais le bloc compilé à l'écran", () => {
  const r = fs.readFileSync("app/api/profile/import-posts/route.js", "utf8");
  assert.match(r, /publicStyleNotes\(profile\.styleNotes, writingProfile\)/);
});

test("vocabulaire : une étape à part, après « Votre voix » ; ni dans l'étape voix ni dans l'onboarding ; jamais bloquante", () => {
  const ids = [...page.slice(page.indexOf("const PROFILE_STAGES = ["), page.indexOf("const PROFILE_STAGES = [") + 6000).matchAll(/\n    id: "(\w+)",/g)].map((m) => m[1]);
  assert.deepEqual(ids.slice(ids.indexOf("voice"), ids.indexOf("voice") + 3), ["voice", "vocabulary", "sources"]);
  const voice = view.slice(view.indexOf('stage.id === "voice"'), view.indexOf("{/* 3b · Votre vocabulaire */}"));
  assert.ok(!/VocabularyEditor/.test(voice), "plus dans l'étape voix");
  const vocab = view.slice(view.indexOf('stage.id === "vocabulary"'), view.indexOf("{/* 4 · Vos sources */}"));
  assert.match(vocab, /<ImportPostsPanel/); assert.match(vocab, /<VocabularyEditor [^>]*vocabulary=\{profile\.writingProfile\.vocabulary\}/);
  assert.match(vocab, /vocabulary-needs-profile/, "sans profil : explication et renvoi vers « Votre voix »");
  assert.match(page, /label: "Vos mots et expressions retenus", bonus: true/, "ne bloque pas la complétude du profil");
  assert.match(page, /vocabulary: "vocabulary", sources: "knowledge"/);
  assert.ok(!/VocabularyEditor/.test(wizard), "pas dans l'onboarding");
});

test("étape « Votre voix » : ni import des posts ni style déduit ; l'import est à l'étape vocabulaire ; progression et liens suivent", () => {
  const voice = view.slice(view.indexOf('stage.id === "voice"'), view.indexOf("{/* 3b · Votre vocabulaire */}"));
  assert.ok(!/ImportPostsPanel|field-styleNotes|dropped-notes|VocabularyEditor/.test(voice));
  const vocab = view.slice(view.indexOf('stage.id === "vocabulary"'), view.indexOf("{/* 4 · Vos sources */}"));
  assert.match(vocab, /<ImportPostsPanel/);
  assert.ok(!/field-styleNotes|profile-learned-style|dropped-notes/.test(page), "plus de zone de style déduit nulle part");
  assert.match(page, /styleNotes: profile\?\.writingProfile \? "" : \(profile\?\.styleNotes \?\? ""\)/, "l'ancien texte est vidé au prochain enregistrement d'un profil de rédaction");
  assert.match(page, /styleNotes: "vocabulary", vocabulary: "vocabulary"/, "« Compléter » ouvre la bonne étape");
  const stages = page.slice(page.indexOf("const PROFILE_STAGES = ["), page.indexOf("// Champ du profil → étape"));
  const voiceItems = stages.slice(stages.indexOf('id: "voice"'), stages.indexOf('id: "vocabulary"'));
  assert.ok(!/Vos anciens posts importés/.test(voiceItems));
  assert.match(stages.slice(stages.indexOf('id: "vocabulary"'), stages.indexOf('id: "sources"')), /Vos anciens posts importés/);
});
