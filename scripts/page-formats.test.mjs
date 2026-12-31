// Page « Images, carrousels et vidéos » : contenu fidèle au code, limites publiées, reliée au menu et au plan du site.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const page = lire("app/produit/formats/page.js");
const texte = lire("lib/produitFormats.js");

test("la page répond dès l'introduction, reste fermée avec le Produit, a une FAQ structurée", () => {
  assert.match(page, /data-testid="formats-reponse"/);
  assert.match(page, /if \(!produitOuvert\(\)\) notFound\(\)/);
  assert.match(page, /FAQPage/);
  assert.match(page, /data-testid="formats-limites"/);
});
test("les chiffres viennent du code, pas du texte", async () => {
  const { FORMATS } = await import("../lib/produitFormats.js");
  const { PLANS } = await import("../lib/plans.js");
  assert.match(FORMATS[0][1].join(" "), new RegExp(`${PLANS.pro.imagesPerMonth} images par mois`));
  assert.equal(PLANS.essentiel.imagesPerMonth, 0);
  assert.match(lire("app/api/videos/route.js"), /200 Mo maximum/);
  assert.match(texte, /200 Mo au plus/);
});
test("les fonctions décrites existent", () => {
  for (const f of ["app/api/image/generate/route.js", "app/api/image/template/route.js", "app/api/image/carousel-pdf/route.js", "app/api/videos/route.js"]) assert.ok(lire(f).length > 0, f);
  assert.match(lire("app/api/image/generate/route.js"), /generateImageB64/);
});
test("aucune promesse non tenue : pas de génération de vidéo, pas de garantie", () => {
  assert.match(texte, /Vercéa ne génère pas de vidéo/);
  assert.doesNotMatch(page + texte.replace(/ne prouve rien/g, ""), /garantit|garantie|100 ?%|infaillible/i);
});
test("page reliée au menu Produit, au plan du site et à la page Produit", () => {
  assert.match(lire("components/v2/SousNavProduit.js"), /\/produit\/formats/);
  assert.match(lire("lib/siteNav.js"), /\["\/produit\/formats", 0\.8\]/);
  assert.match(lire("app/produit/page.js"), /href="\/produit\/formats"/);
  assert.match(lire("components/site/ProduitV3.js"), /href="\/produit\/formats"/);
});
test("page Produit (refonte) : haut de page en deux colonnes (titre qui passe à la ligne de lui-même), pôle 4 cite images, carrousels et vidéo", () => {
  const v3 = lire("components/site/ProduitV3.js");
  assert.match(v3, /<HeroPourQui\s+testid="produit-hero"/);
  assert.match(v3, /liaisons\("Un environnement de travail pour la communication éditoriale\."\)/);
  assert.match(v3, /images générées par IA \(offres Pro et Agence\), carrousels publiés en document PDF, script et plan de tournage/);
});
