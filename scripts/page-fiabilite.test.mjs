// Page « Fiabilité » : contenu fidèle au code, sans promesse non tenue, reliée au menu et au plan du site.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const page = lire("app/produit/fiabilite/page.js");
const texte = lire("lib/produitFiabilite.js");

test("la page répond dès l'introduction et reste fermée avec le Produit", () => {
  assert.match(page, /data-testid="fiabilite-reponse"/);
  assert.match(page, /if \(!produitOuvert\(\)\) notFound\(\)/);
  assert.match(page, /FAQPage/);
});
test("les limites sont publiées et aucune garantie n'est promise", () => {
  assert.match(page, /data-testid="fiabilite-limites"/);
  assert.match(texte, /Il ne garantit pas qu'un chiffre est exact/);
  assert.match(texte, /Il n'a pas de certification de sécurité/);
  assert.doesNotMatch(page + texte.replace(/ne garantit pas|pas des garanties|pas une garantie/g, ""), /garantit|garantie|100 ?%|sans erreur|infaillible/i);
});
test("les contrôles décrits existent dans le code", () => {
  for (const f of ["lib/figureCheck.js", "lib/consigneRules.js", "lib/knowledgeText.js", "lib/linkedinRules.js"]) assert.ok(lire(f).length > 0, f);
  assert.match(lire("lib/knowledgeText.js"), /factIsGrounded/);
});
test("pas de fonction réservée (compagnon éditorial) ni de lead/IA tierce promis", () => {
  assert.doesNotMatch(texte, /relecture indépendante|compagnon éditorial|lead/i);
});
test("page reliée au menu Produit et au plan du site", () => {
  assert.match(lire("components/v2/SousNavProduit.js"), /\/produit\/fiabilite/);
  assert.match(lire("lib/siteNav.js"), /\["\/produit\/fiabilite", 0\.8\]/);
});
