// Référencement modifiable dans l'administration : application des remplacements, validation, câblage des pages, valeurs d'origine fidèles.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { applySeo, validateSeo, TITLE_MAX, DESCRIPTION_MAX } from "../lib/cms/seo.js";
import { SEO_PAGES } from "../lib/cms/seoPages.js";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const fichierPage = (path) => (path === "/" ? "app/page.js" : `app${path}/page.js`);
// Pages dont les métadonnées d'origine sont déclarées dans un composant de la refonte
const COMPOSANT = { "/": "components/home/HomeV3.js", "/produit": "components/site/ProduitV3.js", "/produit/methode": "components/site/MethodeV3.js", "/preuves": "components/site/PreuvesV3.js", "/agences": "components/site/AgencesV3.js", "/entreprises": "components/site/EntreprisesV3.js", "/demonstrations": "components/site/DemonstrationsV3.js" };

test("remplacement : titre et description remplacent ceux du code, avec l'aperçu de partage ; sans remplacement, rien ne change", () => {
  const base = { title: "T", description: "D", alternates: { canonical: "/x" }, openGraph: { type: "website" } };
  assert.equal(applySeo(base, undefined), base);
  assert.equal(applySeo(base, null), base);
  const m = applySeo(base, { title: "  Nouveau   titre ", description: "Nouvelle description" });
  assert.equal(m.title, "Nouveau titre");
  assert.equal(m.description, "Nouvelle description");
  assert.deepEqual(m.openGraph, { type: "website", title: "Nouveau titre", description: "Nouvelle description" });
  assert.equal(m.twitter.title, "Nouveau titre");
  assert.deepEqual(m.alternates, base.alternates);
  assert.equal(m.robots, undefined);
});

test("remplacement : un seul champ renseigné garde l'autre du code ; « ne pas indexer » pose robots", () => {
  const base = { title: "T", description: "D" };
  const m = applySeo(base, { description: "Seule la description" });
  assert.equal(m.title, "T");
  assert.equal(m.description, "Seule la description");
  assert.equal(m.openGraph.title, undefined);
  assert.deepEqual(applySeo(base, { noindex: true }).robots, { index: false, follow: false });
  assert.equal(applySeo(base, { noindex: false }).robots, undefined);
});

test("validation : page connue, longueurs bornées, formulations interdites refusées, rien à garder = null", () => {
  assert.equal(validateSeo("/inconnue", { title: "x" }).ok, false);
  assert.equal(validateSeo("/tarifs", { title: "x".repeat(TITLE_MAX + 1) }).ok, false);
  assert.equal(validateSeo("/tarifs", { description: "x".repeat(DESCRIPTION_MAX + 1) }).ok, false);
  assert.equal(validateSeo("/tarifs", { title: "Une base de leads automatiques" }).ok, false);
  assert.deepEqual(validateSeo("/tarifs", { title: "  ", description: "", noindex: false }), { ok: true, entry: null });
  assert.deepEqual(validateSeo("/tarifs", { title: " Tarifs et offres ", description: "Trois offres.", noindex: true, autre: 1 }), { ok: true, entry: { title: "Tarifs et offres", description: "Trois offres.", noindex: true } });
});

test("chaque page de la liste applique les remplacements avec son propre chemin", () => {
  for (const { path } of SEO_PAGES) {
    const src = read(fichierPage(path));
    assert.match(src, new RegExp(`withSeo\\("${path.replace(/[/-]/g, "\\$&")}", `), `${path} : withSeo("${path}", …)`);
    assert.match(src, /export async function generateMetadata\(\)/, path);
    assert.doesNotMatch(src, /export const metadata\b/, `${path} : deux déclarations de métadonnées`);
    assert.match(src, /force-dynamic|connection\(|Shell/, `${path} : page rendue à la requête (les remplacements ne se figent pas au build)`);
  }
});

test("valeurs d'origine fidèles : le début du titre et de la description de chaque page figure dans le code de la page", () => {
  for (const { path, title, description } of SEO_PAGES) {
    const src = (read(fichierPage(path)) + (COMPOSANT[path] ? read(COMPOSANT[path]) : "")).replace(/\$\{BRAND_NAME\}/g, "Vercéa").replace(/\$\{TRIAL_DAYS\}/g, "14");
    assert.ok(src.includes(title.slice(0, 30)), `${path} : titre « ${title} » absent du code`);
    if (description) assert.ok(src.includes(description.slice(0, 40)), `${path} : description « ${description.slice(0, 40)}… » absente du code`);
  }
});

test("chemins uniques, tous publics, aucun article de blog ni page non indexable", () => {
  const chemins = SEO_PAGES.map((p) => p.path);
  assert.equal(new Set(chemins).size, chemins.length);
  for (const interdit of ["/beta", "/demo-editoriale", "/app", "/motion"]) assert.ok(!chemins.includes(interdit), interdit);
});

test("administration : API réservée à l'administrateur, onglet présent, plan du site sans les pages « ne pas indexer »", () => {
  const api = read("app/api/admin/seo/route.js");
  assert.equal((api.match(/requireAdmin\(req\)/g) || []).length, 2, "GET et PUT");
  assert.match(api, /validateSeo\(path, body\)/);
  assert.match(api, /memoClear\(\)/);
  const app = read("app/app/page.js");
  assert.match(app, /\{ id: "seo", label: "Référencement" \}/);
  assert.match(app, /<SeoAdmin showToast=\{showToast\} \/>/);
  assert.match(read("app/sitemap.js"), /filter\(\(\[path\]\) => !seo\[path\]\?\.noindex\)/);
});
