import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("Connexion Instagram : la permission des statistiques est demandée", () => {
  assert.match(read("app/api/instagram/auth/route.js"), /instagram_business_basic,instagram_business_content_publish,instagram_business_manage_insights/);
});

test("Suppression de données : route signée pour Meta, route de l'utilisateur, page publique", () => {
  const cb = read("app/api/instagram/data-deletion/route.js");
  assert.match(cb, /verifySignedRequest\(params\.get\("signed_request"\), secret\)/);
  assert.match(cb, /confirmation_code/);
  assert.match(cb, /suppression-donnees-instagram\?code=/);
  assert.match(cb, /if \(!secret\)[\s\S]*?503/); // secret absent : refus, jamais de suppression
  const own = read("app/api/instagram/delete-data/route.js");
  assert.match(own, /Non connecté[\s\S]*?401/);
  assert.match(own, /deleteInstagramData\(userId\)/);
  const lib = read("lib/instagramData.js");
  assert.match(lib, /instagramAccount\.deleteMany\(\{ where: \{ userId \} \}\)/);
  assert.match(lib, /networkPost\.updateMany\(\{\s*where: \{ userId, network: "instagram" \}/);
  assert.doesNotMatch(lib, /draft\.delete|networkPost\.deleteMany/); // les textes des posts restent
  assert.match(read("app/suppression-donnees-instagram/page.js"), /Supprimer mes données Instagram/);
  assert.match(read("app/sitemap.js"), /suppression-donnees-instagram/);
});

test("Politique de confidentialité : une section Instagram existe toujours, même si la page a été modifiée en base", () => {
  const fp = read("lib/footer-pages.js");
  assert.match(fp, /heading: "Données reçues d'Instagram \(Meta\)"/);
  assert.match(fp, /key === "confidentialite" && !sections\.some\(\(x\) => \/instagram\/i\.test/);
});

test("Connexions : bouton « Supprimer mes données Instagram » quand Instagram est connecté", () => {
  const page = read("app/app/page.js");
  assert.match(page, /data-testid="instagram-delete-data"/);
  assert.match(page, /fetch\("\/api\/instagram\/delete-data", \{ method: "POST" \}\)/);
});
