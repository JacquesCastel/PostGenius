import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cutPreview, PREVIEW_LIMITS } from "../lib/channelPreview.js";

test("aperçu LinkedIn : coupure à trois lignes ou 210 caractères, au mot près", () => {
  assert.deepEqual(cutPreview("Court", "linkedin"), { visible: "Court", hidden: "", cut: false });
  const lines = cutPreview("a\nb\nc\nd\ne", "linkedin");
  assert.equal(lines.visible, "a\nb\nc");
  assert.equal(lines.cut, true);
  assert.equal(lines.hidden, "d\ne");
  const long = cutPreview("mot ".repeat(100), "linkedin");
  assert.ok(long.visible.length <= PREVIEW_LIMITS.linkedin.chars);
  assert.ok(long.cut);
  assert.ok(!long.visible.endsWith("mo"), "pas de mot coupé");
});

test("aperçu Instagram : légende coupée vers 125 caractères, deux lignes", () => {
  const r = cutPreview("Première ligne\nDeuxième\nTroisième", "instagram");
  assert.equal(r.visible, "Première ligne\nDeuxième");
  assert.ok(r.cut);
  const l = cutPreview("x".repeat(300), "instagram");
  assert.equal(l.visible.length, 125);
  assert.equal(cutPreview("", "instagram").cut, false);
});

test("l'écran « Programmer » affiche l'aperçu du canal actif, avec l'image", () => {
  const ds = readFileSync(new URL("../components/app/DirectSchedule.js", import.meta.url), "utf8");
  assert.match(ds, /<ChannelPreview kind=\{cur\.kind\} text=\{texts\[current\]/);
  const cp = readFileSync(new URL("../components/app/ChannelPreview.js", import.meta.url), "utf8");
  assert.match(cp, /aspect-square/);
  assert.match(cp, /voir plus/);
});
