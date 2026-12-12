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

test("Mes posts sur téléphone : onglets d'état sur une rangée qui défile, titre réduit, « ? » à droite", () => {
  const shell = readFileSync(new URL("../components/app/ShellV2.js", import.meta.url), "utf8");
  assert.match(shell, /flex flex-nowrap sm:flex-wrap gap-2 overflow-x-auto sm:overflow-visible/);
  assert.match(shell, /text-\[1\.75rem\] sm:text-\[2\.25rem\]/);
  assert.match(page, /bottom-24 md:bottom-5 right-3 md:right-auto w-9 h-9 md:w-11 md:h-11/);
  assert.match(page, /flex-1 min-w-0 sm:flex-none sm:max-w-full/);
  assert.match(page, /flex flex-wrap items-center justify-center gap-x-3 gap-y-2 min-w-0 flex-1/);
});

test("Calendrier vide : un bouton mène au prochain post prévu, et les trois actions s'alignent sur téléphone", () => {
  assert.match(page, /data-testid="calendar-jump"/);
  assert.match(page, /const goToEvent = \(\) => \{[\s\S]*?setMonth\(new Date\(d\.getFullYear\(\), d\.getMonth\(\), 1\)\)/);
  assert.match(page, /grid grid-cols-2 sm:flex sm:flex-wrap gap-2 mt-3 pt-3 border-t border-gray-100" data-testid="calendar-entries"/);
});

test("Relecture sur téléphone : barre d'actions en grille (principal en haut, pleine largeur), non collante, compagnon éditorial qui passe à la ligne", () => {
  assert.match(page, /md:sticky md:top-4 z-30 bg-white\/95/);
  assert.match(page, /grid grid-cols-2 sm:flex sm:items-center sm:flex-wrap sm:justify-end gap-2 sm:gap-1\.5 w-full sm:w-auto/);
  assert.match(page, /order-first sm:order-last col-span-2 sm:col-auto/);
  const adv = readFileSync(new URL("../components/EditorialAdvisor.js", import.meta.url), "utf8");
  assert.match(adv, /flex items-start justify-between gap-x-3 gap-y-2 flex-wrap/);
});
