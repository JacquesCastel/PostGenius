// Page « Toutes les fonctionnalités » : chaque ligne s'appuie sur le comparatif des offres, aucune fonction désactivée, reliée au menu.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const lib = lire("lib/produitFonctionnalites.js");
const page = lire("app/produit/fonctionnalites/page.js");
const comparatif = lire("lib/planFeatures.js");

test("les libellés du comparatif cités existent (l'offre est lue dans le code, jamais écrite à la main)", () => {
  const cites = [...lib.matchAll(/", "([^"]+)"\],/g)].map((m) => m[1]);
  assert.ok(cites.length >= 20, `lignes citées : ${cites.length}`);
  for (const l of cites) assert.ok(comparatif.includes(`label: "${l}"`), l);
  assert.match(lib, /unlockedBy\(row\)/);
});
test("sept groupes, de la connaissance à l'équipe, avec images, carrousels et vidéo", () => {
  assert.equal((lib.match(/\{ id: "/g) || []).length, 7);
  for (const m of [/Images générées par IA/, /Carrousels publiés en document PDF/, /Vidéo : script, plan de tournage, téléprompteur/]) assert.match(lib, m);
});
test("la page répond dès l'introduction, reste fermée avec le Produit, est centrée", () => {
  assert.match(page, /data-testid="fonctionnalites-reponse"/);
  assert.match(page, /if \(!produitOuvert\(\)\) notFound\(\)/);
  assert.match(page, /<div className="entete-centre">/);
});
test("aucune fonction désactivée ni garantie", () => {
  assert.doesNotMatch(lib + page, /\bleads?\b|notés? par l'IA|commenter et réagir|suggestion de réponse|garantit|garantie|100 ?%/i);
});
test("page reliée au menu Produit et à la page Produit", () => {
  assert.match(lire("components/v2/SousNavProduit.js"), /\/produit\/fonctionnalites/);
  assert.match(lire("lib/siteNav.js"), /\["\/produit\/fonctionnalites", 0\.9\]/);
  assert.match(lire("app/produit/page.js"), /href="\/produit\/fonctionnalites"/);
  assert.match(lire("components/site/ProduitV3.js"), /href="\/produit\/fonctionnalites"/);
});
