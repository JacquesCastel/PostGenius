import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { agencesOuvert } from "../lib/siteAgences.js";
import { pagesOuvertes, colonnesPied, pagesPlanDuSite } from "../lib/siteNav.js";

const src = fs.readFileSync(new URL("../app/agences/page.js", import.meta.url), "utf8");

test("/agences : fermée sans interrupteur, absente de la navigation et du plan du site", () => {
  assert.equal(agencesOuvert({}), false);
  assert.equal(agencesOuvert({ SITE_AGENCES: "1" }), true);
  const ferme = pagesOuvertes({ env: {} });
  assert.ok(!JSON.stringify(colonnesPied(ferme)).includes("/agences"));
  assert.ok(!pagesPlanDuSite(ferme).some(([p]) => p === "/agences"));
});

test("/agences : ouverte, le lien et le plan du site suivent", () => {
  const o = pagesOuvertes({ env: { SITE_AGENCES: "1" } });
  assert.ok(JSON.stringify(colonnesPied(o)).includes("/agences"));
  assert.ok(pagesPlanDuSite(o).some(([p]) => p === "/agences"));
});

test("/agences : les chiffres viennent des offres, pas du texte", () => {
  assert.match(src, /notFound\(\)/);
  assert.match(src, /PLANS\.agence/);
  assert.match(src, /MAX_AGENCY_CLIENTS/);
  assert.doesNotMatch(src, /129|\b25 clients\b/);
});

test("/tarifs : renvoi vers /agences seulement si la page est ouverte", () => {
  const t = fs.readFileSync(new URL("../app/tarifs/page.js", import.meta.url), "utf8");
  assert.match(t, /agencesOuvert\(\) && .*href="\/agences"/s);
});
