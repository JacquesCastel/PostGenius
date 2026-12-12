import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const r = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("Instagram seulement : la cible « instagram » est acceptée à la création et à la modification, avec un compte Instagram", () => {
  for (const f of ["app/api/drafts/route.js", "app/api/drafts/[id]/route.js"]) assert.match(r(f), /target !== "instagram"/, f);
  assert.match(r("lib/targetOwnership.js"), /target === "instagram"[\s\S]*instagramAccount/);
});

test("Instagram seulement : le planificateur ne publie pas sur LinkedIn et passe par la version Instagram", () => {
  const s = r("lib/scheduler.js");
  const i = s.indexOf("INSTAGRAM_TARGET) {");
  assert.ok(i > 0, "branche Instagram seul");
  assert.ok(i < s.indexOf("publishForUser(draft.userId"), "avant la publication LinkedIn");
  assert.match(s.slice(i, i + 400), /continue;/);
});

test("Instagram seulement : image obligatoire, version relue réutilisée, sinon adaptée automatiquement", () => {
  const s = r("lib/instagramOnly.js");
  assert.match(s, /Instagram exige une image/);
  assert.match(s, /networkPost\.findFirst/);
  assert.match(s, /draft\.text/);
  assert.match(s, /status: "publié"/);
});

test("Instagram seulement : route de publication immédiate réservée aux posts dédiés", () => {
  const s = r("app/api/drafts/[id]/instagram/route.js");
  assert.match(s, /draft\.target !== INSTAGRAM_TARGET/);
  assert.match(s, /publishInstagramOnlyDraft/);
});

test("Instagram seulement : l'adaptation IA est partagée entre la route d'adaptation et la publication", () => {
  assert.match(r("app/api/networks/adapt/route.js"), /adaptTextForNetwork/);
  assert.match(r("lib/networkAdapt.js"), /export async function adaptTextForNetwork/);
});

test("Instagram seulement : l'écran propose la destination et publie par la route dédiée", () => {
  const s = r("app/app/page.js");
  assert.match(s, /Sur Instagram seulement/);
  assert.match(s, /Instagram seulement/);
  assert.match(s, /\/api\/drafts\/\$\{p\.id\}\/instagram/);
});

test("Instagram depuis un post LinkedIn déjà publié : bouton dans l'historique, version adaptée relue dans le panneau réseaux", () => {
  const s = r("app/app/page.js");
  assert.match(s, /data-testid="post-to-instagram"/);
  assert.match(s, /\{networksDraft && \([\s\S]{0,400}<NetworksPanel draft=\{networksDraft\}/);
});

test("Instagram seulement : le texte généré est réécrit en légende Instagram, et une destination changée après coup est adaptée avant l'envoi", () => {
  const s = r("app/app/page.js");
  assert.match(s, /target === "instagram" && data\.text[\s\S]{0,400}\/api\/networks\/adapt/);
  assert.match(s, /const ensureInstagramVersion/);
  assert.match(s, /if \(!\(await ensureInstagramVersion\(d\)\)\) return;/);
  assert.match(r("app/api/networks/adapt/route.js"), /text, format, brief \} = await req\.json/);
});

test("Instagram : la publication vise le compte du jeton (« me »), pas l'identifiant mémorisé à la connexion", () => {
  const s = r("lib/publish-instagram.js");
  assert.match(s, /const igUserId = "me"/);
});
