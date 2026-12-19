import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { checkGenerationLimit, genLimitConfig, GEN_DEFAULTS, generationGate, isGenerationRoute } from "../lib/aiLimits.js";
import { cronAuthorized } from "../lib/cronAuth.js";
import { needsEmailVerification, sessionClaims, sessionVersionValid, hashToken, newVerificationToken } from "../lib/accountSecurity.js";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("limites de génération : valeurs pilotes par défaut, réglables par variable d'environnement", () => {
  assert.deepEqual(genLimitConfig({}), { off: false, perMin: 10, perDay: 100 });
  assert.equal(GEN_DEFAULTS.perMin, 10);
  assert.equal(GEN_DEFAULTS.perDay, 100);
  assert.deepEqual(genLimitConfig({ GEN_LIMIT_PER_MIN: "3", GEN_LIMIT_PER_DAY: "7" }), { off: false, perMin: 3, perDay: 7 });
  assert.equal(genLimitConfig({ GEN_LIMIT_PER_MIN: "abc" }).perMin, 10, "valeur invalide : défaut");
});

test("limites de génération : la 11e requête de la minute est refusée, par espace", () => {
  const env = {};
  for (let i = 0; i < 10; i++) assert.equal(checkGenerationLimit("u-min", env).ok, true);
  const r = checkGenerationLimit("u-min", env);
  assert.equal(r.ok, false);
  assert.equal(r.scope, "minute");
  assert.equal(checkGenerationLimit("autre-espace", env).ok, true, "un autre espace n'est pas affecté");
});

test("limites de génération : plafond quotidien", () => {
  const env = { GEN_LIMIT_PER_MIN: "1000", GEN_LIMIT_PER_DAY: "5" };
  for (let i = 0; i < 5; i++) assert.equal(checkGenerationLimit("u-day", env).ok, true);
  const r = checkGenerationLimit("u-day", env);
  assert.equal(r.ok, false);
  assert.equal(r.scope, "jour");
});

test("passerelle du middleware : session obligatoire et limites sur chaque route de génération", () => {
  const routes = ["/api/generate", "/api/generate/source", "/api/generate/context", "/api/generate/explain", "/api/score", "/api/score/rewrite", "/api/networks/adapt", "/api/campaign/brief", "/api/campaign/outline", "/api/campaign/questions", "/api/profile/analyze", "/api/image/generate", "/api/media/generate", "/api/sources/suggest", "/api/linkedin/comments/suggest", "/api/events/abc123/generate", "/api/events/abc123/photo"];
  for (const r of routes) {
    assert.equal(isGenerationRoute(r), true, r);
    const anon = generationGate(r, "POST", null, {});
    assert.equal(anon.status, 401, `${r} sans session`);
    assert.equal(anon.body.code, "auth_required");
    assert.equal(generationGate(r, "GET", null, {}), null, "seuls les POST sont concernés");
  }
  assert.equal(isGenerationRoute("/api/drafts"), false);
  assert.equal(isGenerationRoute("/api/chat"), false);
  const env = {};
  const s = { userId: "agence", clientId: "client-gate" };
  for (let i = 0; i < 10; i++) assert.equal(generationGate("/api/generate", "POST", s, env), null);
  const blocked = generationGate("/api/generate", "POST", s, env);
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers["Retry-After"], "60");
  assert.equal(generationGate("/api/generate", "POST", { userId: "agence", clientId: "autre-client" }, env), null, "la limite est par espace client");
});

test("le moteur gelé n'est pas modifié : l'authentification vit au middleware", () => {
  assert.match(read("middleware.js"), /generationGate\(pathname, req\.method, await getSessionData\(req\)\)/);
  assert.doesNotMatch(read("app/api/generate/route.js"), /aiLimits/);
});

test("tâches planifiées : CRON_SECRET obligatoire en production, ouvert seulement hors production", () => {
  assert.equal(cronAuthorized(null, { NODE_ENV: "production" }), false);
  assert.equal(cronAuthorized("Bearer x", { NODE_ENV: "production" }), false);
  assert.equal(cronAuthorized("Bearer s3cret", { NODE_ENV: "production", CRON_SECRET: "s3cret" }), true);
  assert.equal(cronAuthorized("Bearer autre!", { NODE_ENV: "production", CRON_SECRET: "s3cret" }), false);
  assert.equal(cronAuthorized(null, { NODE_ENV: "development" }), true);
  assert.equal(cronAuthorized("Bearer x", { NODE_ENV: "development", CRON_SECRET: "s3cret" }), false);
  assert.match(read("app/api/cron/publish-due/route.js"), /cronAuthorized\(/);
});

test("confirmation d'adresse : seuls les comptes d'inscription libre non confirmés sont concernés", () => {
  assert.equal(needsEmailVerification({ emailVerificationRequired: true, emailVerifiedAt: null }), true);
  assert.equal(needsEmailVerification({ emailVerificationRequired: true, emailVerifiedAt: new Date() }), false);
  assert.equal(needsEmailVerification({ emailVerificationRequired: false, emailVerifiedAt: null }), false, "comptes existants : non concernés");
  assert.equal(needsEmailVerification(null), false);
  assert.deepEqual(sessionClaims({ sessionVersion: 3, emailVerificationRequired: true }), { sv: 3, unverified: true, readOnly: false, mustEnroll2fa: false });
});

test("jetons de confirmation : 64 caractères hexadécimaux, seule l'empreinte est stockée", () => {
  const { token, tokenHash } = newVerificationToken();
  assert.match(token, /^[a-f0-9]{64}$/);
  assert.equal(hashToken(token), tokenHash);
  assert.notEqual(token, tokenHash);
});

test("révocation : un jeton plus ancien que la version du compte est refusé", () => {
  assert.equal(sessionVersionValid(0, 0), true);
  assert.equal(sessionVersionValid(undefined, 0), true, "jetons déjà émis (sans version) : valables jusqu'au premier changement");
  assert.equal(sessionVersionValid(0, 1), false);
  assert.equal(sessionVersionValid(2, 2), true);
});

test("câblage : middleware, inscription, connexion, réinitialisation", () => {
  const mw = read("middleware.js");
  assert.match(mw, /session\?\.unverified/);
  assert.match(mw, /email_unverified/);
  assert.doesNotMatch(mw, /accountSecurity/, "le middleware (edge) ne doit pas importer node:crypto");
  const reg = read("app/api/auth/register/route.js");
  assert.match(reg, /emailVerificationRequired: true/);
  assert.match(reg, /sendVerificationEmail/);
  assert.equal((reg.match(/emailVerifiedAt: new Date\(\)/g) || []).length, 2, "invitations (équipe et test) : adresse prouvée par le lien");
  assert.match(read("lib/loginSuccess.js"), /sessionClaimsFor\(user\.id\)/);
  const reset = read("app/api/auth/reset-password/route.js");
  assert.match(reset, /sessionVersion: \{ increment: 1 \}/);
  assert.match(read("lib/sessionToken.js"), /isSessionRevoked\(data\)/);
  assert.match(read("lib/sessionRevocation.js"), /sessionVersionValid\(data\.sv/);
  assert.match(read("prisma/schema.prisma"), /emailVerificationRequired Boolean\s+@default\(false\)/);
});

test("connexion : la réponse porte emailUnverified (sinon l'écran de confirmation n'apparaît qu'au rechargement)", async () => {
  const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("../lib/loginSuccess.js", import.meta.url), "utf8");
  assert.ok(src.includes("emailUnverified: needsEmailVerification(user)"));
});
