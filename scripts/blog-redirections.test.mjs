import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { ANCIENS_SLUGS, slugActuel } from "../lib/blogRedirections.js";

test("blog : l'ancienne adresse de l'article « Pilotez … » est redirigée vers l'adresse actuelle", () => {
  assert.equal(slugActuel("nouveau-pilotez-linkeepost-depuis-claude-chatgpt-codex-ou-cursor"), "nouveau-pilotez-vercea-depuis-claude-chatgpt-codex-ou-cursor");
  assert.equal(slugActuel("c-est-quoi-linkeepost-l-outil-qui-pilote-votre-presence-linkedin"), "c-est-quoi-vercea-l-outil-qui-pilote-votre-presence-linkedin");
  assert.equal(slugActuel("un-autre-article"), null);
  assert.equal(slugActuel("constructor"), null, "pas de piège avec les propriétés héritées");
});

test("blog : aucune ancienne adresse ne pointe vers elle-même, et la page redirige avant le 404", () => {
  for (const [ancien, actuel] of Object.entries(ANCIENS_SLUGS)) assert.notEqual(ancien, actuel);
  const page = fs.readFileSync(new URL("../app/blog/[slug]/page.js", import.meta.url), "utf8");
  assert.match(page, /permanentRedirect\(`\/blog\/\$\{actuel\}`\)/);
  assert.ok(page.indexOf("permanentRedirect(`") < page.indexOf("notFound();\n  }"), "redirection avant notFound");
});
