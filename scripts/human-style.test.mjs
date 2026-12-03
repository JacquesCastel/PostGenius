// Le style « humain » : les tics d'IA sont interdits dans tous les prompts de génération (accroche théâtrale, négation/affirmation, règle de trois, nous/je, question ouverte finale).
import test from "node:test";
import assert from "node:assert/strict";
import { writingRulesPrompt, HUMAN_STYLE_INSTRUCTION } from "../lib/linkedinRules.js";

test("le bloc de style est présent dans chaque variante du prompt", () => {
  for (const o of [undefined, { factBoundary: true }, { factBoundary: "B2" }, { factBoundary: "B2b" }]) {
    const p = writingRulesPrompt(1300, o);
    assert.ok(p.includes(HUMAN_STYLE_INSTRUCTION));
    assert.ok(p.indexOf(HUMAN_STYLE_INSTRUCTION) < p.indexOf("PRIORITÉ"), "les consignes de l'auteur restent prioritaires");
  }
});
test("le bloc couvre les tics visés", () => {
  for (const re of [/Ce n'est pas X\. C'est Y/, /RÈGLE DE TROIS/, /ACCROCHE THÉÂTRALE/, /« nous » à « je »/, /ABSTRACTION CREUSE/, /n'invente pas d'exemple/i]) assert.match(HUMAN_STYLE_INSTRUCTION, re);
  assert.match(writingRulesPrompt(1300), /jamais de question ouverte générique/);
  assert.match(writingRulesPrompt(1300), /jamais posés en fin de paragraphe/);
});

test("la consigne couvre les calques de l'anglais, « Pas pour X, mais pour Y » et le test de l'oral", () => {
  assert.match(HUMAN_STYLE_INSTRUCTION, /TRADUCTIONS LITTÉRALES/);
  assert.match(HUMAN_STYLE_INSTRUCTION, /construit sur la précédente/);
  assert.match(HUMAN_STYLE_INSTRUCTION, /Pas pour X, mais pour Y/);
  assert.match(HUMAN_STYLE_INSTRUCTION, /TEST DE L'ORAL/);
});
