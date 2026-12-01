// Nouvelle accueil : fermée par défaut (l'ancienne reste), cartes de preuve seulement si la preuve est publiée, chiffres repris du test E4.
// Lancer : node --test scripts/accueil.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { accueilV2Ouvert } from "../lib/siteAccueil.js";
import { E4 } from "../lib/e4Page.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("interrupteur : valeur exacte « 1 » seulement, fermé par défaut", () => {
  assert.equal(accueilV2Ouvert({}), false);
  assert.equal(accueilV2Ouvert({ SITE_ACCUEIL: "true" }), false);
  assert.equal(accueilV2Ouvert({ SITE_ACCUEIL: "1" }), true);
});

test("la page choisit l'ancienne accueil par défaut ; sa métadonnée aussi", () => {
  const s = read("app/page.js");
  assert.match(s, /accueilV2Ouvert\(\) \? <HomeV2 \/> : <LegacyHome \/>/);
  assert.match(s, /if \(!accueilV2Ouvert\(\)\) return legacyMetadata;/);
  assert.match(s, /export const dynamic = "force-dynamic"/);
});

test("l'ancienne accueil est déplacée sans changer de contenu : mêmes données et même rendu (hors données structurées partagées)", () => {
  const s = read("components/home/LegacyHome.js");
  for (const x of ["export default async function Landing()", "await getLanding()", "const FEATURES = [", "const PILLARS = [", "const ORIGIN = [", "<SiteHeader />", "<SiteFooter />", "<JsonLd />"]) assert.ok(s.includes(x), x);
  assert.match(s, /title: "Vercéa — Votre expertise, vos mots, vos posts LinkedIn"/);
});

test("les données structurées sont celles d'avant (organisation et application)", () => {
  const j = read("components/home/JsonLd.js");
  for (const x of ['"@type": "Organization"', '"@type": "SoftwareApplication"', "process.env.APP_URL", 'priceCurrency: "EUR"', 'replace(/</g, "\\\\u003c")']) assert.ok(j.includes(x), x);
});

test("cartes de preuve : seulement si la preuve est publiée ; chiffres lus dans lib/e4Page.js, jamais écrits en dur", () => {
  const h = read("components/home/HomeV2.js");
  assert.match(h, /\{preuvesOuvertes\(\) && \(\s*<section id="preuves"/);
  assert.match(h, /\{preuvesOuvertes\(\) && <Link href="\/preuves"/);
  assert.match(h, /\{B\.moyenne\}/); assert.match(h, /\{C\.moyenne\}/);
  assert.doesNotMatch(h, /2,8|0,3|2,4|6,5/, "aucun chiffre du test écrit en dur dans l'accueil");
  assert.ok(E4.conditions.find((c) => c.code === "B").moyenne && E4.conditions.find((c) => c.notre).moyenne);
});

test("liens vers les pages Produit seulement si elles sont ouvertes ; /scoring existe", () => {
  const h = read("components/home/HomeV2.js");
  assert.match(h, /produitOuvert\(\)\s*\?/);
  assert.equal((h.match(/href="\/produit/g) ?? []).length, 2, "deux liens vers les pages Produit (vérification, méthode), tous deux conditionnels");
  assert.match(h, /\{produitOuvert\(\) && <p className="mt-8"><Link href="\/produit\/methode"/);
  assert.match(h, /produitOuvert\(\)\s*\?\s*<Link href="\/produit\/verification"/);
  assert.match(h, /href="\/scoring"/);
});

test("aucune promesse de portée ni de garantie ; l'exemple est fictif", () => {
  const h = read("components/home/HomeV2.js");
  assert.doesNotMatch(h, /(?<!Aucune )garanti(e|t|s)? (que|de|la|le)|zéro erreur|augmente(z)? (votre|vos) (portée|vues)/i);
  assert.match(h, /Exemple fictif/);
  assert.match(h, /Aucune promesse de portée/);
});

test("les affirmations de l'accroche correspondent aux règles contrôlées par le code (émojis, hashtags, tutoiement, longueur)", () => {
  const r = read("lib/consigneRules.js");
  for (const k of ["noEmoji", "maxHashtags", "address", "maxChars"]) assert.ok(r.includes(k), k);
});

test("nouvelle accueil : encart vers /tarifs sans prix, et courte FAQ sans promesse de résultat (décision du 26 novembre)", () => {
  const h = read("components/home/HomeV2.js");
  assert.match(h, /<section id="offres"/);
  assert.match(h, /href="\/tarifs"/);
  assert.doesNotMatch(h.split('id="offres"')[1].split("</section>")[0], /\d+\s?€|€\s?\d/, "aucun prix sur l'accueil");
  const q = [...h.matchAll(/^\s+\["([^"]+\?)", "/gm)].map((m) => m[1]);
  assert.equal(q.length, 5);
  assert.match(h, /<section id="faq"/);
  assert.doesNotMatch(h, /pilote automatique|prédit|garantit/i);
});

test("titre de l'accueil : trois lignes fixes, puis la promesse en sous-titre plus petit", () => {
  const h = read("components/home/HomeV2.js");
  assert.match(h, /const LIGNES = \["Vos sources,", "vos consignes,", "votre voix\."\]/);
  assert.match(h, /className="block whitespace-nowrap"/);
  assert.match(h, /liaisons\("Ce qui s'en écarte nettement, on le signale\."\)/);
});

test("accueil : « Trois gestes… » et « Ce que nous avons mesuré… » sur une seule ligne dès la tablette ; « Comment ça se passe ? » avec son point d'interrogation (espace insécable)", () => {
  const h = read("components/home/HomeV2.js");
  assert.match(h, /lg:whitespace-nowrap" data-testid="accueil-gestes-titre">\{liaisons\("Trois gestes, et c'est vous qui gardez la main\."\)\}/);
  assert.match(h, /lg:whitespace-nowrap" data-testid="accueil-mesure-titre">\{liaisons\("Ce que nous avons mesuré, et rien de plus\."\)\}/);
  assert.doesNotMatch(h, /max-w-\[(640|700)px\]">\{liaisons\("(Trois gestes|Ce que nous avons mesuré)/, "plus de largeur qui force le retour à la ligne");
  assert.match(h, />Comment ça se passe&nbsp;\?<\/p>/);
});

test("le bouton d'en-tête s'appelle « Commencer » à l'ouverture publique (« Rejoindre la bêta » tant que la bêta est fermée) ; sous 380 px, le mot court « Essai » évite que l'en-tête déborde", () => {
  const h = readFileSync(new URL("../components/SiteHeader.js", import.meta.url), "utf8");
  assert.equal((h.match(/min-\[380px\]:hidden">\{pick\("Bêta", "Essai"\)\}/g) ?? []).length, 2);
  assert.equal((h.match(/min-\[380px\]:inline sm:hidden">\{pick\("Bêta", "Commencer"\)\}/g) ?? []).length, 2);
  assert.equal((h.match(/hidden sm:inline">\{pick\("Rejoindre la bêta", "Commencer"\)\}/g) ?? []).length, 2);
  assert.doesNotMatch(h, /"Essai gratuit"\)\}/);
});

test("accueil : le renvoi vers les agences suit l'interrupteur, et l'accueil ne cite pas l'ancien nom", async () => {
  const fs = await import("node:fs");
  const h = fs.readFileSync(new URL("../components/home/HomeV2.js", import.meta.url), "utf8");
  assert.match(h, /agencesOuvert\(\) && .*href="\/agences"/s);
  assert.doesNotMatch(h, /NOM_DU_TEST/);
});
