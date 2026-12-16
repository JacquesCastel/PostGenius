// Page « Validation client » : contenu fidèle au code, ouverte seulement avec le Produit, reliée au menu et au plan du site.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const page = lire("app/produit/validation-client/page.js");
const faq = lire("lib/produitValidation.js");
const approve = lire("app/api/approve/[token]/[draftId]/route.js");
const relances = lire("lib/engagementEmails.js");

test("la page répond dès l'introduction et reste fermée avec le Produit", () => {
  assert.match(page, /data-testid="validation-reponse"/);
  assert.match(page, /if \(!produitOuvert\(\)\) notFound\(\)/);
  assert.match(page, /application\/ld\+json/);
});
test("ce que la page affirme correspond au code", () => {
  assert.match(approve, /status: "programmé"/);              // valider : le post est programmé
  assert.match(approve, /Précisez ce qu'il faut modifier/);  // commentaire obligatoire
  assert.match(relances, /3 \* DAY/);                        // relance tous les 3 jours
  assert.match(relances, /remindersSent >= 3/);              // 3 relances au plus
  assert.match(faq, /tous les 3 jours/);
  assert.match(faq, /3 relances/);
  assert.match(faq, /pilote automatique/);
});
test("aucune promesse que le code ne tient pas", () => {
  assert.doesNotMatch(page + faq, /garantit|garantie|100 ?%/i);
});
test("page reliée au menu Produit et au plan du site", () => {
  assert.match(lire("components/v2/SousNavProduit.js"), /\/produit\/validation-client/);
  assert.match(lire("lib/siteNav.js"), /\["\/produit\/validation-client", 0\.8\]/);
});
