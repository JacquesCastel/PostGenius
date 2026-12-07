// Refonte du site commercial (branche feature/vercea-commercial-website-v2) : isolation et socle (lot S0), accueil (lot S1).
// Lancer : node --test scripts/site-refonte.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { previewActif, siteV2Actif, ouvert } from "../lib/sitePreview.js";
import { pagesOuvertes, navEntete, colonnesPied, pagesPlanDuSite, pourQui } from "../lib/siteNav.js";
import { accueilV3Ouvert, accueilV2Ouvert } from "../lib/siteAccueil.js";
import { consultantsOuvert, demosOuvert, entreprisesOuvert } from "../lib/siteNouvellesPages.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const liens = (nav) => nav.map(([h]) => h);

test("sans interrupteur : rien de nouveau n'est ouvert, le site est celui d'avant", () => {
  assert.equal(previewActif({}), false);
  assert.equal(siteV2Actif({}), false);
  assert.equal(accueilV3Ouvert({}), false);
  assert.equal(accueilV2Ouvert({}), false);
  assert.equal(consultantsOuvert({}) || demosOuvert({}) || entreprisesOuvert({}), false);
  const o = pagesOuvertes({ env: {} });
  assert.deepEqual(liens(navEntete(o)), ["/fonctionnalites", "/tarifs", "/blog", "/contact"]);
  assert.deepEqual(pagesPlanDuSite(o), []);
  // un interrupteur propre ne change pas la navigation d'avant tant que le nouveau site n'est pas actif
  assert.deepEqual(liens(navEntete(pagesOuvertes({ env: { SITE_CONSULTANTS: "1" } }))), ["/fonctionnalites", "/tarifs", "/blog", "/contact"]);
});

test("SITE_PREVIEW et SITE_V2 ouvrent tout le nouveau site ; seul SITE_V2 est la mise en production", () => {
  for (const env of [{ SITE_PREVIEW: "1" }, { SITE_V2: "1" }]) {
    assert.equal(siteV2Actif(env), true);
    assert.equal(accueilV3Ouvert(env), true);
    assert.ok(consultantsOuvert(env) && demosOuvert(env) && entreprisesOuvert(env));
  }
  assert.equal(previewActif({ SITE_V2: "1" }), false, "SITE_V2 ne rend pas le site non indexable");
  assert.equal(ouvert({ SITE_DEMOS: "1" }, "SITE_DEMOS"), true);
  assert.equal(ouvert({ SITE_DEMOS: "0" }, "SITE_DEMOS"), false);
});

test("navigation de la refonte : Produit · Pour qui · Démonstrations · Preuves · Tarifs · Blog · Contact ; Expert, Agence, Entreprise dans cet ordre", () => {
  const o = pagesOuvertes({ env: { SITE_V2: "1" }, aPropos: undefined });
  const nav = navEntete({ ...o, apropos: false });
  assert.deepEqual(liens(nav), ["/produit", "/consultants-experts", "/demonstrations", "/preuves", "/tarifs", "/blog", "/contact"]);
  const pq = nav[1];
  assert.equal(pq[1], "Pour qui");
  assert.deepEqual(pq[2], [["/consultants-experts", "Expert"], ["/agences", "Agence"], ["/entreprises", "Entreprise"]]);
  assert.deepEqual(pourQui({ consultants: false, agences: true, entreprises: false }), [["/agences", "Agence"]]);
});

test("le plan du site et le pied de page n'annoncent que les pages ouvertes", () => {
  const o = pagesOuvertes({ env: { SITE_V2: "1" } });
  const plan = pagesPlanDuSite(o).map(([h]) => h);
  for (const h of ["/consultants-experts", "/agences", "/entreprises", "/demonstrations"]) assert.ok(plan.includes(h), h);
  assert.ok(!pagesPlanDuSite(pagesOuvertes({ env: {} })).length);
  const c = colonnesPied(o).produit.map(([h]) => h);
  assert.ok(c.includes("/consultants-experts") && c.includes("/demonstrations"));
});

test("prévisualisation non indexable : robots.txt, plan du site vide, balise robots, aucun effet sur la production sans interrupteur", () => {
  assert.match(read("app/robots.js"), /if \(previewActif\(\)\) return \{ rules: \[\{ userAgent: "\*", disallow: "\/" \}\] \}/);
  assert.match(read("app/sitemap.js"), /if \(previewActif\(\)\) return \[\]/);
  assert.match(read("app/layout.js"), /previewActif\(\) \? \{ robots: \{ index: false/);
  assert.match(read("Caddyfile.preview.exemple"), /X-Robots-Tag "noindex/);
  assert.match(read("Caddyfile.preview.exemple"), /basic_auth/);
});

test("l'instance de prévisualisation est isolée de la production", () => {
  const c = read("docker-compose.preview.yml");
  assert.match(c, /name: postgenius-preview/);
  assert.match(c, /env_file: \.env\.preview/);
  assert.match(c, /SITE_PREVIEW: "1"/);
  assert.doesNotMatch(c, /\.\/data:/, "pas de volume de données partagé avec la production");
  assert.doesNotMatch(read("Caddyfile"), /preview/, "le Caddyfile de production n'est pas modifié");
});

test("les pages de la refonte répondent 404 tant que leur page n'est pas ouverte", () => {
  for (const [dir, fn] of [["consultants-experts", "consultantsOuvert"], ["demonstrations", "demosOuvert"], ["entreprises", "entreprisesOuvert"]]) {
    assert.match(read(`app/${dir}/page.js`), new RegExp(`if \\(!${fn}\\(\\)\\) notFound\\(\\);`), dir);
  }
});

test("accueil : l'ancienne accueil reste servie sans interrupteur ; la nouvelle porte l'accroche et le cadre de marque", () => {
  const page = read("app/page.js");
  assert.match(page, /if \(accueilV3Ouvert\(\)\) return <HomeV3 \/>;\s*return accueilV2Ouvert\(\) \? <HomeV2 \/> : <LegacyHome \/>;/);
  const h = read("components/home/HomeV3.js");
  assert.match(h, /Vous avez beaucoup plus à transmettre que vous ne l'imaginez\./);
  assert.match(h, /Et si nous commencions par ce que vous savez \?/);
  for (const t of ["est le métier.", "est l'outil.", "est la matière première.", "est la valeur recherchée."]) assert.ok(h.includes(t), t);
  // Expert, Agence, Entreprise dans cet ordre ; Entreprise présenté comme pilote
  const i = ["Expert", "Agence", "Entreprise"].map((n) => h.indexOf(`nom: "${n}"`));
  assert.ok(i[0] > 0 && i[0] < i[1] && i[1] < i[2]);
  assert.match(h, /Programme pilote/);
  assert.doesNotMatch(h, /\bSSO\b|gouvernance|viral|gain de temps|10 ?x|productivité/i);
});

test("accueil : l'exemple « 37 % » reste dans la section des contrôles, pas dans l'illustration principale", () => {
  assert.doesNotMatch(read("components/site/CapitalIllustration.js"), /37/);
  assert.match(read("components/home/HomeV3.js"), /data-testid="accueil-exemple"/);
});
