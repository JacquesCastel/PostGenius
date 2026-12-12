// Légende IA d'un réel Instagram : consigne, route et écran.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { reelCaptionPrompt, REEL_BRIEF_MIN } from "../lib/networks.js";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("la consigne reprend la description, interdit d'inventer et de décrire des images non vues", () => {
  const p = reelCaptionPrompt("Trois erreurs à éviter avant un salon");
  assert.match(p, /Trois erreurs à éviter avant un salon/);
  assert.match(p, /2200 caractères/);
  assert.match(p, /Rien d'inventé/);
  assert.match(p, /Tu ne vois pas la vidéo/);
  assert.match(p, /3 à 5 hashtags/);
  assert.ok(reelCaptionPrompt("x".repeat(5000)).length < 3000); // description plafonnée
  assert.equal(REEL_BRIEF_MIN, 10);
});

test("route : description trop courte refusée avant tout appel IA", () => {
  const r = read("app/api/networks/adapt/route.js");
  assert.match(r, /if \(format === "reel"\)[\s\S]*?b\.length < REEL_BRIEF_MIN[\s\S]*?status: 400/);
  assert.match(r, /captionForReel\(userId, b\)/);
});

test("écran Réel : description, bouton, retour à la légende précédente", () => {
  const s = read("components/app/ReelStory.js");
  assert.match(s, /data-testid="reel-brief"/);
  assert.match(s, /format: "reel", brief: brief\.trim\(\)/);
  assert.match(s, /data-testid="reel-undo"/);
  assert.match(s, /format === "reel" && \(\s*<div data-testid="reel-brief">/);
});
