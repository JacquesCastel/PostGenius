import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cleanNetworkPost, adaptPrompt, NETWORKS } from "../lib/networks.js";
const s = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("une version exige un réseau connu, un texte, et respecte la longueur du réseau", () => {
  assert.ok(cleanNetworkPost({ network: "tiktok", text: "abc" }).error);
  assert.ok(cleanNetworkPost({ network: "facebook", text: " " }).error);
  assert.equal(cleanNetworkPost({ network: "instagram", text: "x".repeat(3000) }).text.length, NETWORKS.instagram.maxChars);
});

test("la consigne d'adaptation porte les règles de chaque réseau et le texte d'origine", () => {
  const ig = adaptPrompt("instagram", "Mon post.");
  assert.match(ig, /2200/); assert.match(ig, /hashtags/); assert.match(ig, /Mon post\./); assert.match(ig, /Pas de tiret cadratin/);
  const fb = adaptPrompt("facebook", "Mon post.");
  assert.match(fb, /Facebook/); assert.match(fb, /conversationnel/);
});

test("les routes sont filtrées par utilisateur et la publication suit LinkedIn", () => {
  for (const f of ["app/api/drafts/[id]/networks/route.js", "app/api/drafts/[id]/networks/publish/route.js", "app/api/networks/adapt/route.js", "app/api/facebook/me/route.js"]) assert.match(s(f), /getEffectiveUserId/);
  assert.match(s("app/api/drafts/[id]/networks/route.js"), /Instagram exige une image/);
  assert.match(s("lib/scheduler.js"), /publishNetworkPostsForDraft\(draft\.id\)/);
  assert.match(s("app/api/drafts/[id]/route.js"), /publishNetworkPostsForDraft\(id\)/);
  assert.match(s("lib/networkPublish.js"), /status: \{ in: \["programmé", "erreur"\] \}/);
  assert.match(s("app/app/page.js"), /<NetworksPanel draft=\{draft\}/);
});

test("Facebook : texte seul ou image, jeton de page chiffré, connexion par état OAuth lié au compte visé", () => {
  assert.match(s("lib/publish-facebook.js"), /photos/);
  assert.match(s("lib/publish-facebook.js"), /decryptToken/);
  assert.match(s("app/api/facebook/callback/route.js"), /encryptToken/);
  assert.match(s("app/api/facebook/callback/route.js"), /oauthTargetMatches/);
});
