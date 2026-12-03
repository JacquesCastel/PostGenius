// Détection des tics d'IA dans un texte généré, et passe de correction branchée sur /api/generate.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { detectAiTells, repairPrompt } from "../lib/aiTells.js";
const kinds = (t) => detectAiTells(t).map((x) => x.kind);

const POST = `Un merci sincère, ça ne s'oublie pas. 🙏

La différence tient rarement aux budgets : elle tient à la qualité de ce qu'on a accepté de regarder ensemble, à ce que l'entreprise porte vraiment, à ce qui mérite d'être compris par ses publics.

Ce que ce client a vécu, c'est une cohérence retrouvée. 🎯 Ce n'est pas un résultat que nous livrons à la fin d'un projet : c'est quelque chose qui se construit dans la durée, dans les arbitrages, dans les reformulations successives.

En partant de la réalité de l'entreprise, de ses preuves, de ses personnes.`;

test("le post signalé par l'auteur est détecté : négation, triplets, calque, émoji en milieu de texte", () => {
  const k = kinds(POST);
  assert.ok(k.includes("negation") && k.includes("triplet") && k.includes("calque") && k.includes("emoji"));
  assert.ok(k.filter((x) => x === "triplet").length >= 3);
});
test("variantes de la négation", () => {
  for (const t of ["Ce n'est pas un audit. C'est une écoute.", "Il ne s'agit pas de communiquer mais de convaincre.", "Pas pour séduire, mais pour convaincre.", "Le vrai travail est dans la façon dont le récit est construit, pas dans la façon dont il est formulé."])
    assert.ok(kinds(t).includes("negation"), t);
});
test("un texte naturel ne déclenche rien (pas de faux positif)", () => {
  assert.deepEqual(detectAiTells("Nous avons signé un contrat avec un nouveau client, des PME et des collectivités. Les équipes, les partenaires et les fournisseurs sont prévenus. Merci à eux.\n\nRendez-vous lundi à 9 h. ✅"), []);
  assert.deepEqual(detectAiTells(""), []);
});
test("la consigne de reprise liste les passages et interdit d'ajouter des faits", () => {
  const p = repairPrompt("Texte.", [{ quote: "Ce n'est pas X : c'est Y", hint: "négation puis affirmation" }]);
  assert.match(p, /Ce n'est pas X : c'est Y/);
  assert.match(p, /N'ajoute aucun fait/);
});
test("la passe de correction est branchée sur le texte simple et les variantes, avec repli sur le texte d'origine", () => {
  const route = fs.readFileSync(new URL("../app/api/generate/route.js", import.meta.url), "utf8");
  const repair = fs.readFileSync(new URL("../lib/aiTellsRepair.js", import.meta.url), "utf8");
  assert.match(repair, /export async function repairAiTells/);
  assert.match(repair, /return text;/);
  assert.match(route, /result\.text = stripAiDashes\(await repairAiTells/);
  assert.match(route, /Promise\.all\(result\.variants\.map/);
});

test("repairAiTells : un seul appel, seulement si un tic est détecté, repli sur l'original (échec, texte trop court, aucune amélioration)", () => {
  const src = fs.readFileSync(new URL("../lib/aiTellsRepair.js", import.meta.url), "utf8");
  assert.match(src, /if \(!before\.length\) return text;/);
  assert.match(src, /if \(!res\.ok\) return text;/);
  assert.match(src, /text\.trim\(\)\.length \* 0\.6\) return text/);
  assert.match(src, /detectAiTells\(stripAiDashes\(fixed\)\)\.length < before\.length \? fixed : text/);
  assert.match(src, /catch \{\s*return text;/);
  assert.equal((src.match(/fetch\(/g) ?? []).length, 1);
});
