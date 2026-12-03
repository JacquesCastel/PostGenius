// Sur grand écran (shell v2), « Générer mon post » et « Plus d'options » sont dans le bloc « Votre idée, en quelques mots » ; sur mobile ils restent en bas de page.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const src = fs.readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");
test("les actions de création sont dans le bloc idée sur desktop, sans doublon d'identifiants", () => {
  assert.match(src, /const topicActions = \(sfx = ""\) =>/);
  assert.match(src, /data-testid=\{`create-generate\$\{sfx\}`\}/);
  const blockStart = src.indexOf('data-testid="create-block-topic"');
  const inline = src.indexOf('data-testid="create-actions-inline"');
  assert.ok(inline > blockStart && inline - blockStart < 40000);
  assert.match(src, /hidden md:block mt-5 pt-5 border-t border-slate-100" data-testid="create-actions-inline">\{topicActions\(\)\}/);
  assert.match(src, /<div className="md:hidden">\{topicActions\("-mobile"\)\}<\/div>/);
});
