// Les tirets cadratins sont supprimés de toutes les générations (consigne + nettoyage garanti en sortie).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { stripAiDashes, stripAiDashesIn } from "../lib/humanText.js";
import { HUMAN_STYLE_INSTRUCTION } from "../lib/linkedinRules.js";
const read = (f) => fs.readFileSync(new URL(f, import.meta.url), "utf8");

test("incise entre tirets : parenthèses ; tiret isolé : virgule", () => {
  assert.equal(stripAiDashes("ses publics — clients, talents, partenaires — ne perçoivent pas"), "ses publics (clients, talents, partenaires) ne perçoivent pas");
  assert.equal(stripAiDashes("Une idée — simple."), "Une idée, simple.");
  assert.equal(stripAiDashes("mot—mot"), "mot, mot");
  assert.equal(stripAiDashes("A – b"), "A, b");
});
test("tiret de liste en début de ligne : trait d'union ; texte sans tiret inchangé", () => {
  assert.equal(stripAiDashes("— un\n— deux"), "- un\n- deux");
  assert.equal(stripAiDashes("Rien à changer - ici."), "Rien à changer - ici.");
  assert.equal(stripAiDashes(undefined), undefined);
});
test("aucun tiret cadratin ne subsiste, y compris dans posts[] et variants[]", () => {
  const out = stripAiDashesIn({ posts: [{ title: "Post 1 — Teaser", text: "a — b — c" }] , text: "x — y" }, ["text"]);
  assert.ok(!/—/.test(out.posts[0].text) && !/—/.test(out.text));
  assert.equal(out.posts[0].title, "Post 1 — Teaser");
});
test("la consigne l'interdit et cible les structures binaires et ternaires", () => {
  assert.match(HUMAN_STYLE_INSTRUCTION, /TIRETS CADRATINS/);
  assert.match(HUMAN_STYLE_INSTRUCTION, /dans la façon dont/);
  assert.match(HUMAN_STYLE_INSTRUCTION, /la stratégie donne/);
});
test("le nettoyage est branché sur chaque génération", () => {
  for (const f of ["../app/api/generate/route.js", "../lib/campaign.js", "../app/api/score/rewrite/route.js", "../app/api/events/[id]/generate/route.js", "../app/api/advisor/rewrite/route.js", "../app/api/advisor/rewrite-all/route.js"])
    assert.match(read(f), /stripAiDashes/, f);
});
