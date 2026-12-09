// Interface du profil de rédaction (niveaux 1 à 3) : branchement et garde-fous, sans navigateur.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const panel = fs.readFileSync("components/app/WritingProfilePanel.js", "utf8");
const page = fs.readFileSync("app/app/page.js", "utf8");

test("le panneau est monté dans l'étape « voix » du profil, après les consignes libres", () => {
  assert.match(page, /import WritingProfilePanel from "@\/components\/app\/WritingProfilePanel"/);
  const i = page.indexOf('id="field-styleNotes"'), j = page.indexOf("<WritingProfilePanel");
  assert.ok(i > 0 && j > i, "après le champ styleNotes");
});

test("trois niveaux, niveau 1 ouvert par défaut, niveaux 2 et 3 repliés", () => {
  assert.match(panel, /useState\(\[true, false, false\]\)/);
  for (const n of [1, 2, 3]) assert.match(panel, new RegExp(`<Level n=\\{${n}\\}`));
});

test("couvre les six réglages et enregistre via /api/profile (writingProfile), jamais styleNotes", () => {
  for (const k of ["warmth", "voice", "emoji", "frenchStrict", "allowEmDash", "orthography", "hashMode", "closing", "strict"]) assert.ok(panel.includes(k), k);
  assert.match(panel, /fetch\("\/api\/profile", \{ method: "PUT"/);
  assert.match(panel, /writingProfile: raw/);
  assert.ok(!/styleNotes/.test(panel), "le panneau ne touche pas aux notes libres");
});

test("l'enregistrement est bloqué tant que le profil est invalide ou inchangé", () => {
  assert.match(panel, /disabled=\{saving \|\| !check\.ok \|\| !dirty\}/);
  assert.match(panel, /validateWritingProfile\(raw\)/);
});

test("les gestionnaires du panneau sont définis (régression : `set` manquant rendait tous les clics inertes)", () => {
  for (const name of ["set", "setLock", "setRule", "toggle", "saveMaster", "send"]) assert.match(panel, new RegExp(`const ${name} = `), name);
  // tout appel set("…") du panneau pointe vers une définition locale
  assert.ok(/set\("warmth"/.test(panel) && /const set = \(k, v\)/.test(panel));
});
