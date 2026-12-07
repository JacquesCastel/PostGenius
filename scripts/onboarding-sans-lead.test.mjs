// L'assistant d'onboarding et le profil ne parlent plus de « lead » (scoring désactivé en production).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync("app/app/page.js", "utf8");
const companion = readFileSync("lib/profileCompanion.js", "utf8");

test("onboarding : plus de « bon lead » ni de « Cible et contacts »", () => {
  assert.doesNotMatch(page, /bon lead/i);
  assert.doesNotMatch(page, /Cible et contacts/);
  assert.doesNotMatch(companion, /bon lead/i);
});

test("onboarding : formulation « bon contact » en place", () => {
  assert.match(page, /Un bon contact pour vous/);
  assert.match(page, /Qu'est-ce qu'un bon contact pour vous \?/);
});
