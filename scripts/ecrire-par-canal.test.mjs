import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const wc = readFileSync(new URL("../components/app/WriteChannels.js", import.meta.url), "utf8");
const page = readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");
const hub = readFileSync(new URL("../components/app/ShellV2.js", import.meta.url), "utf8");
const ds = readFileSync(new URL("../components/app/DirectSchedule.js", import.meta.url), "utf8");

test("écrire par canal : idée, humeur, canaux, une version par canal", () => {
  assert.match(wc, /\/api\/generate/);
  assert.match(wc, /\/api\/networks\/adapt/);
  assert.match(wc, /MOOD_CHOICES/);
  assert.match(wc, /Écrire les \$\{shown\.length\} version/);
  assert.match(wc, /Réécrire depuis LinkedIn/);
  assert.match(wc, /Instagram exige une image/);
});

test("écrire par canal : pied de page brouillon / maintenant / moment", () => {
  assert.match(wc, /Enregistrer en brouillon/);
  assert.match(wc, /Publier maintenant/);
  assert.match(wc, /Choisir le moment/);
  assert.match(wc, /\/api\/drafts\/direct/);
});

test("câblage : vue compose, carte Écrire, préremplissage de Programmer", () => {
  assert.match(page, /view === "compose"/);
  assert.match(page, /<WriteChannels /);
  assert.match(page, /prefill=\{composePrefill\}/);
  assert.match(hub, /id: "compose", title: "Un post"/);
  assert.match(ds, /prefill\?\.texts/);
});
