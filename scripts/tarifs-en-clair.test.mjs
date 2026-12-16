// Page /tarifs : les offres sont aussi écrites en toutes lettres, avec une FAQ ; tous les chiffres viennent de lib/plans.js.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLANS, PLAN_IDS, TRIAL_DAYS } from "../lib/plans.js";
import { OFFRES_TEXTE, FAQ_TARIFS, phraseOffre } from "../lib/tarifsTexte.js";

const page = readFileSync(new URL("../app/tarifs/page.js", import.meta.url), "utf8");

test("chaque offre est décrite avec son prix et ses quotas réels", () => {
  assert.equal(OFFRES_TEXTE.length, PLAN_IDS.length);
  for (const o of OFFRES_TEXTE) {
    const t = phraseOffre(o);
    assert.ok(t.includes(`${PLANS[o.id].price} € HT`), `${o.id} : prix`);
    assert.ok(t.includes(String(PLANS[o.id].knowledgeSources)), `${o.id} : sources`);
  }
  const essentiel = phraseOffre(OFFRES_TEXTE[0]);
  assert.match(essentiel, /15 posts générés par mois/);
  assert.match(essentiel, /Non inclus : images IA/);
  assert.match(phraseOffre(OFFRES_TEXTE[2]), /jusqu'à 25 clients gérés/);
});

test("la FAQ reprend la durée d'essai, la résiliation et l'annuel", () => {
  const tout = FAQ_TARIFS.map(([q, r]) => `${q} ${r}`).join(" ");
  assert.ok(tout.includes(`${TRIAL_DAYS} jours`));
  assert.match(tout, /résiliable à tout moment/);
  assert.match(tout, /9 mois payés sur 12/);
  assert.match(tout, /Pro 441 € HT par an/);
  assert.doesNotMatch(tout, /garantit|remboursé|gratuit à vie/i);
});

test("la page affiche le texte, la FAQ et les données structurées", () => {
  assert.match(page, /data-testid="tarifs-en-clair"/);
  assert.match(page, /data-testid="tarifs-faq"/);
  assert.match(page, /"@type": "FAQPage"/);
  assert.match(page, /"@type": "Offer"/);
});

test("l'en-tête de la page est centré, aussi dans le nouveau style", () => {
  assert.match(page, /<div className="entete-centre" data-testid="tarifs-entete">/);
  assert.doesNotMatch(page, /max-w-2xl \$\{siteV2Actif\(\)/);
});

test("le texte d'introduction nomme Vercéa", () => {
  assert.match(page, /Essayez Vercéa 14 jours gratuitement/);
  assert.match(page, /Les offres de Vercéa se distinguent/);
});
