// Clé de test propre à ce fichier : la CI en pose une qui n'est pas au format attendu.
process.env.TOKEN_ENCRYPTION_KEY = "ab".repeat(32);
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { etatJeton, renouvelerJetonInstagram, renouvelerJetonsInstagram, RENOUVELER_DES } from "../lib/instagramToken.js";
import { encryptToken, decryptToken } from "../lib/crypto.js";

const J = 86_400_000;
const now = new Date("2026-12-09T10:00:00Z");
const dans = (j) => new Date(now.getTime() + j * J);

test("état du jeton : valide, à renouveler dans les 20 derniers jours, expiré, inconnu", () => {
  assert.equal(etatJeton(dans(40), now).etat, "valide");
  assert.equal(etatJeton(dans(RENOUVELER_DES), now).etat, "a_renouveler");
  assert.equal(etatJeton(dans(3), now).etat, "a_renouveler");
  assert.equal(etatJeton(dans(-1), now).etat, "expire");
  assert.equal(etatJeton(null, now).etat, "inconnu");
});

const compte = (o = {}) => ({ id: "c1", pageToken: encryptToken("ancien-jeton"), expiresAt: dans(5), updatedAt: dans(-30), ...o });
const faux = (reponse) => { const appels = []; return { appels, fetchFn: async (u) => { appels.push(u); return reponse; } }; };
const base = () => { const maj = []; return { maj, instagramAccount: { update: async (a) => { maj.push(a); }, findMany: async () => [compte()] } }; };

test("renouvellement : appelle refresh_access_token, chiffre le nouveau jeton et recule l'expiration", async () => {
  const f = faux({ ok: true, json: async () => ({ access_token: "nouveau", expires_in: 5_184_000 }) }), db = base();
  const r = await renouvelerJetonInstagram(compte(), { fetchFn: f.fetchFn, db, now });
  assert.equal(r.ok, true);
  assert.match(f.appels[0], /graph\.instagram\.com\/refresh_access_token\?.*grant_type=ig_refresh_token/);
  assert.match(f.appels[0], /access_token=ancien-jeton/);
  assert.equal(db.maj[0].data.expiresAt.getTime(), now.getTime() + 5_184_000_000);
  assert.notEqual(db.maj[0].data.pageToken, "nouveau", "jamais en clair");
  assert.equal(decryptToken(db.maj[0].data.pageToken), "nouveau");
});

test("renouvellement : un jeton expiré n'est pas appelé (il faut reconnecter), un jeton de moins de 24 h non plus", async () => {
  const f = faux({ ok: true, json: async () => ({}) }), db = base();
  assert.deepEqual(await renouvelerJetonInstagram(compte({ expiresAt: dans(-2) }), { fetchFn: f.fetchFn, db, now }), { ok: false, raison: "expire" });
  assert.equal((await renouvelerJetonInstagram(compte({ updatedAt: new Date(now.getTime() - 3600_000) }), { fetchFn: f.fetchFn, db, now })).raison, "trop_recent");
  assert.equal(f.appels.length, 0);
  assert.equal(db.maj.length, 0);
});

test("renouvellement : un refus d'Instagram ne modifie rien et ne lève pas", async () => {
  const f = faux({ ok: false, status: 400, json: async () => ({ error: { message: "Invalid token" } }) }), db = base();
  const r = await renouvelerJetonInstagram(compte(), { fetchFn: f.fetchFn, db, now });
  assert.equal(r.ok, false); assert.match(r.raison, /Invalid token/);
  assert.equal(db.maj.length, 0);
  const r2 = await renouvelerJetonInstagram(compte(), { fetchFn: async () => { throw new Error("réseau"); }, db, now });
  assert.equal(r2.ok, false);
});

test("tâche : renouvelle les comptes proches de l'expiration, au plus une fois par heure", async () => {
  const f = faux({ ok: true, json: async () => ({ access_token: "n", expires_in: 5_184_000 }) }), db = base();
  const a = await renouvelerJetonsInstagram({ db, fetchFn: f.fetchFn, now, force: true });
  assert.deepEqual(a, { traites: 1, renouveles: 1, echecs: 0 });
  const b = await renouvelerJetonsInstagram({ db, fetchFn: f.fetchFn, now: new Date(now.getTime() + 60_000) });
  assert.deepEqual(b, { traites: 0, renouveles: 0, echecs: 0 }, "limité à une fois par heure");
});

test("câblage : le planificateur renouvelle, la route me ne renvoie jamais le jeton", () => {
  const s = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  assert.match(s("lib/scheduler.js"), /renouvelerJetonsInstagram\(\)/);
  const me = s("app/api/instagram/me/route.js");
  assert.match(me, /etatJeton\(expiresAt\)/);
  assert.doesNotMatch(me, /pageToken/);
});

test("interface : une connexion expirée invite à reconnecter le compte", () => {
  assert.match(fs.readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8"), /instagram\.jeton === "expire"[\s\S]{0,200}reconnectez votre compte/);
});
