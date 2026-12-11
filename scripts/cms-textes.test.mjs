// Textes du site modifiables dans l'administration : fusion sur les défauts du code, validation, garde-fou, câblage de la page d'accueil.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { mergeTexts, validateTexts, onlyChanged } from "../lib/cms/texts.js";
import { problemesContenu } from "../lib/cms/garde.js";
import { PAGES } from "../lib/cms/pages.js";
import { ACCUEIL_DEFAULTS, ACCUEIL_FLEXIBLE } from "../lib/cms/accueil.js";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const D = { a: "x", liste: [["q1", "r1"], ["q2", "r2"]], paras: ["p1", "p2"], o: { t: "y" } };

test("fusion : rien d'enregistré = les défauts ; un texte modifié remplace le défaut ; une valeur vide ou de mauvaise forme retombe sur le défaut", () => {
  assert.deepEqual(mergeTexts(D, null), D);
  assert.deepEqual(mergeTexts(D, undefined), D);
  const m = mergeTexts(D, { a: "  Z ", o: { t: "" }, liste: "pas une liste", inconnu: "x" });
  assert.equal(m.a, "Z");
  assert.equal(m.o.t, "y");
  assert.deepEqual(m.liste, D.liste);
  assert.ok(!("inconnu" in m));
});

test("fusion : une liste enregistrée remplace le défaut (ajout et retrait d'éléments) et garde la forme des éléments", () => {
  const m = mergeTexts(D, { liste: [["n1", "m1"]], paras: ["a", "b", "c"] });
  assert.deepEqual(m.liste, [["n1", "m1"]]);
  assert.deepEqual(m.paras, ["a", "b", "c"]);
  // un élément mal formé (objet au lieu d'un texte) retombe sur le défaut de sa position
  assert.deepEqual(mergeTexts({ l: ["d1", "d2"] }, { l: [{ x: 1 }, "ok"] }).l, ["d1", "ok"]);
});

test("fusion : le texte est borné et nettoyé des caractères de contrôle", () => {
  assert.equal(mergeTexts({ a: "x" }, { a: "a\u0000b\u0007c" }).a, "abc");
  assert.equal(mergeTexts({ a: "x" }, { a: "é".repeat(9000) }).a.length, 4000);
});

test("validation : forme identique aux défauts, aucun texte vide, nombre fixe sauf listes déclarées souples", () => {
  assert.equal(validateTexts(D, { ...D, a: "" }).ok, false);
  assert.equal(validateTexts(D, { ...D, paras: ["seul"] }).ok, false, "liste fixe");
  assert.equal(validateTexts(D, { ...D, paras: ["seul"] }, { flexible: ["paras"] }).ok, true);
  assert.equal(validateTexts(D, { ...D, paras: [] }, { flexible: ["paras"] }).ok, false, "au moins un élément");
  assert.equal(validateTexts(D, { ...D, liste: [["q"]] }).ok, false);
  assert.equal(validateTexts(D, { a: "x" }).ok, false, "sections manquantes");
  const ok = validateTexts(D, { a: "  b ", liste: D.liste, paras: D.paras, o: { t: "z" }, extra: 1 });
  assert.equal(ok.ok, true);
  assert.deepEqual(Object.keys(ok.texts).sort(), ["a", "liste", "o", "paras"]);
  assert.equal(ok.texts.a, "b");
});

test("enregistrement minimal : seuls les textes qui diffèrent du code sont gardés", () => {
  assert.equal(onlyChanged(D, D), undefined);
  assert.deepEqual(onlyChanged(D, { ...D, o: { t: "k" } }), { o: { t: "k" } });
  assert.deepEqual(onlyChanged(D, { ...D, paras: ["p1"] }), { paras: ["p1"] });
});

test("garde-fou : les formulations interdites par le dépôt sont refusées, les textes actuels de l'accueil passent", () => {
  assert.deepEqual(problemesContenu(ACCUEIL_DEFAULTS), []);
  assert.ok(problemesContenu({ x: "Une base de leads notés par l'IA" }).length >= 1);
  assert.ok(problemesContenu({ x: ["ok", { y: "Un gain de temps énorme" }] }).includes("gain de temps"));
  assert.ok(problemesContenu({ x: "Tout chiffre absent est signalé" }).length >= 1);
  assert.ok(problemesContenu({ x: "Rien n'est publié sans votre accord" }).length === 1);
});

test("accueil : les textes par défaut forment un objet complet et les listes souples existent", () => {
  assert.ok(PAGES.accueil && PAGES.accueil.defaults === ACCUEIL_DEFAULTS);
  for (const sec of ["hero", "constat", "capital", "benefices", "univers", "fonctionnement", "singularite", "faq", "conversion"]) assert.ok(ACCUEIL_DEFAULTS[sec], sec);
  assert.equal(ACCUEIL_DEFAULTS.univers.items.length, 3);
  assert.equal(ACCUEIL_DEFAULTS.capital.cadre.length, 4);
  for (const chemin of ACCUEIL_FLEXIBLE) {
    const v = chemin.split(".").reduce((o, k) => o[k], ACCUEIL_DEFAULTS);
    assert.ok(Array.isArray(v), chemin);
  }
  // le même objet sert de défaut ET de validation : un enregistrement sans modification est accepté
  assert.equal(validateTexts(ACCUEIL_DEFAULTS, ACCUEIL_DEFAULTS, { flexible: ACCUEIL_FLEXIBLE }).ok, true);
});

test("câblage : la page d'accueil lit ses textes via getTexts, l'API est réservée à l'administrateur, l'onglet existe", () => {
  const home = read("components/home/HomeV3.js");
  assert.match(home, /getTexts\("accueil", ACCUEIL_DEFAULTS\)/);
  assert.match(home, /T\.faq\.questions/, "les données structurées FAQPage suivent les textes modifiés");
  assert.doesNotMatch(home, /const FAQ = \[|const TEMPS = \[|const BENEFICES = \[/, "plus de textes en dur dans la page");
  const api = read("app/api/admin/site-texts/route.js");
  assert.equal((api.match(/requireAdmin\(req\)/g) || []).length, 2, "GET et PUT");
  assert.match(api, /problemesContenu/);
  assert.match(api, /memoClear\(\)/);
  const app = read("app/app/page.js");
  assert.match(app, /\{ id: "texts", label: "Textes du site" \}/);
  assert.match(app, /<SiteTextsAdmin showToast=\{showToast\} \/>/);
});
