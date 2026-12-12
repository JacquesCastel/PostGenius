import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");

test("accueil : le bloc « Campagnes en cours » n'apparaît que s'il y a une campagne réellement en cours", () => {
  assert.match(page, /\{canCampaigns && live\.length > 0 && \(/);
  // une campagne dont tous les posts sont publiés est terminée, même si son statut est resté « active »
  assert.match(page, /c\.status === "active" && !\(c\.postCount > 0 && c\.published >= c\.postCount\)/);
});

test("accueil : sans campagne ni « Pour bien démarrer », les idées du copilote prennent toute la largeur, en deux colonnes", () => {
  const src = page;
  assert.match(src, /const sideEmpty = v2 && !\(canCampaigns && live\.length > 0\) && \(startHidden \|\| startItems\.length <= 1\)/);
  assert.match(src, /sideEmpty \? "grid gap-6" : "grid lg:grid-cols-\[1\.35fr_1fr\]/);
  assert.match(src, /cloneElement\(ideas, \{ wide: true \}\)/);
  assert.match(src, /grid md:grid-cols-2 gap-x-8/);
});

test("après une création directe, « Mes posts » se place sur le compte et l'onglet des posts créés", () => {
  assert.match(page, /const afterDirectCreate = \(created = \[\]\) => \{[\s\S]*?if \(first\?\.target\) setTarget\(first\.target\);[\s\S]*?setListCol\(\["programmé", "à valider", "brouillon"\]\.includes\(first\?\.status\)/);
});
