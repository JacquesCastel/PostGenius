import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");

test("accueil : le bloc « Campagnes en cours » n'apparaît que s'il y a une campagne réellement en cours", () => {
  assert.match(page, /\{canCampaigns && live\.length > 0 && \(/);
  // une campagne dont tous les posts sont publiés est terminée, même si son statut est resté « active »
  assert.match(page, /c\.status === "active" && !\(c\.postCount > 0 && c\.published >= c\.postCount\)/);
});
