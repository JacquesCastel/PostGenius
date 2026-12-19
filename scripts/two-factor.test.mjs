import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { base32Encode, base32Decode, hotp, totpAt, verifyTotp, cleanCode, generateSecret, otpauthUri, generateRecoveryCodes, hashRecoveryCode, consumeRecoveryCode, isRecoveryShape, normalizeRecoveryCode, stepAt } from "../lib/totp.js";
import { sessionClaims } from "../lib/accountSecurity.js";
import { can } from "../lib/orgRoles.js";
import { isAuditKind } from "../lib/auditKinds.js";

const lire = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const SECRET = base32Encode(Buffer.from("12345678901234567890")); // secret de test de la RFC 6238 (SHA-1)

test("TOTP : vecteurs de la RFC 6238 (SHA-1, 8 chiffres)", () => {
  assert.equal(SECRET, "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
  for (const [t, code] of [[59, "94287082"], [1111111109, "07081804"], [1111111111, "14050471"], [1234567890, "89005924"], [2000000000, "69279037"], [20000000000, "65353130"]]) {
    assert.equal(hotp(SECRET, Math.floor(t / 30), 8), code, `T=${t}`);
  }
  assert.equal(totpAt(SECRET, 59000), "287082", "6 chiffres = les 6 derniers du code à 8 chiffres");
});

test("base32 : aller-retour, tolérance de saisie, rejet des caractères invalides", () => {
  const buf = Buffer.from([0, 1, 2, 250, 251, 252, 253, 254, 255]);
  assert.deepEqual(base32Decode(base32Encode(buf)), buf);
  assert.deepEqual(base32Decode("gezd gnbv-GY3T QOJQ GEZD GNBV GY3T QOJQ"), Buffer.from("12345678901234567890"));
  assert.equal(base32Decode("0189"), null);
  assert.match(generateSecret(), /^[A-Z2-7]{32}$/);
  assert.notEqual(generateSecret(), generateSecret());
  assert.throws(() => hotp("!!!", 1));
});

test("TOTP : tolérance d'un pas, rejet au-delà, et un code ne sert qu'une fois", () => {
  const now = 1234567890000;
  const code = totpAt(SECRET, now);
  const ok = verifyTotp(SECRET, code, { nowMs: now });
  assert.ok(ok.ok);
  assert.ok(verifyTotp(SECRET, code, { nowMs: now + 30000 }).ok, "un pas plus tard : accepté (horloge du téléphone)");
  assert.ok(verifyTotp(SECRET, code, { nowMs: now - 30000 }).ok);
  assert.equal(verifyTotp(SECRET, code, { nowMs: now + 90000 }).ok, false, "trois pas plus tard : refusé");
  assert.equal(verifyTotp(SECRET, code, { nowMs: now, lastStep: ok.step }).ok, false, "rejeu du même code refusé");
  assert.equal(verifyTotp(SECRET, code, { nowMs: now, lastStep: ok.step - 1 }).ok, true);
  assert.equal(verifyTotp(SECRET, "000000", { nowMs: now }).ok, totpAt(SECRET, now) === "000000" ? true : false);
  assert.equal(verifyTotp(SECRET, "12345", { nowMs: now }).ok, false);
  assert.equal(verifyTotp(SECRET, "abcdef", { nowMs: now }).ok, false);
  assert.equal(verifyTotp(SECRET, null, { nowMs: now }).ok, false);
  assert.equal(cleanCode(" 123 456 "), "123456");
  assert.equal(cleanCode("123-456"), "123456");
  assert.equal(cleanCode("1234567"), null);
  assert.equal(stepAt(59000), 1);
});

test("TOTP : adresse otpauth", () => {
  const u = otpauthUri({ secret: "ABC234", account: "a@b.fr" });
  assert.match(u, /^otpauth:\/\/totp\/Verc%C3%A9a%3Aa%40b\.fr\?secret=ABC234&issuer=Verc%C3%A9a&algorithm=SHA1&digits=6&period=30$/);
});

test("codes de secours : 8 codes, usage unique, seule l'empreinte est conservée", () => {
  const codes = generateRecoveryCodes();
  assert.equal(codes.length, 8);
  assert.equal(new Set(codes).size, 8);
  for (const c of codes) assert.match(c, /^[a-z2-9]{5}-[a-z2-9]{5}$/);
  const hashes = codes.map(hashRecoveryCode);
  assert.ok(!hashes.some((h, i) => h.includes(normalizeRecoveryCode(codes[i]))), "le code n'apparaît pas dans son empreinte");
  const left = consumeRecoveryCode(hashes, codes[3].toUpperCase().replace("-", " "));
  assert.equal(left.length, 7, "casse et séparateur ignorés");
  assert.equal(consumeRecoveryCode(left, codes[3]), null, "un code ne sert qu'une fois");
  assert.equal(consumeRecoveryCode(hashes, "aaaaa-bbbbb"), null);
  assert.equal(consumeRecoveryCode(null, codes[0]), null);
  assert.ok(isRecoveryShape(codes[0]));
  assert.ok(!isRecoveryShape("123456"), "un code à 6 chiffres est un code d'application, pas un code de secours");
  assert.ok(!isRecoveryShape("abc"));
});

test("jeton : le défi n'est jamais une session, et l'obligation d'activer suit l'organisation", () => {
  const tok = lire("lib/sessionToken.js");
  assert.match(tok, /createTwoFactorChallenge[\s\S]*cuid: userId, ch: "2fa"[\s\S]*setExpirationTime\("5m"\)/);
  assert.doesNotMatch(tok.match(/createTwoFactorChallenge[\s\S]*?sign\(secret\(\)\)/)[0], /[^c]uid:/);
  assert.match(tok, /userId: payload\.uid \?\? null/, "une session exige uid : un défi (cuid) ne passe pas");
  assert.match(tok, /payload\.tf = 1/);
  assert.equal(sessionClaims({ orgNeeds2fa: true }).mustEnroll2fa, true);
  assert.equal(sessionClaims({}).mustEnroll2fa, false);
  const rev = lire("lib/sessionRevocation.js");
  assert.match(rev, /requireTwoFactor\) && !u\?\.totpEnabledAt/);
});

test("connexion : sans code valable, aucune session ; le code est limité en essais", () => {
  const login = lire("app/api/auth/login/route.js");
  assert.match(login, /user\.totpEnabledAt && user\.totpSecret[\s\S]*createTwoFactorChallenge[\s\S]*return loginSuccess\(user\)/);
  assert.doesNotMatch(login, /createSessionToken|SESSION_COOKIE/, "la route de connexion ne pose plus elle-même le cookie");
  const v = lire("app/api/auth/two-factor/route.js");
  assert.match(v, /rateLimit\(`2fa-user:\$\{userId\}`, \{ limit: 5/);
  assert.match(v, /rateLimit\(`2fa-ip:/);
  assert.match(v, /readTwoFactorChallenge\(challenge\)/);
  assert.match(v, /checkSecondFactor\(user, code\)[\s\S]*Code incorrect[\s\S]*loginSuccess/);
  assert.match(lire("lib/loginSuccess.js"), /createSessionToken\(user\.id, null, claims\)/);
  const f = lire("lib/twoFactor.js");
  assert.match(f, /totpLastStep: \{ lt: v\.step \}/, "mise à jour conditionnelle : anti-rejeu même en requêtes simultanées");
  assert.match(f, /decryptToken\(user\.totpSecret\)/);
});

test("compte : le secret est chiffré, la désactivation exige mot de passe et code, et l'organisation peut l'interdire", () => {
  const a = lire("app/api/account/two-factor/route.js");
  assert.match(a, /encryptToken\(secret\)/);
  assert.match(a, /bcrypt\.compare\(String\(body\.password/);
  assert.match(a, /body\.action === "disable" && requiredByOrg\(user\)[\s\S]*409/);
  assert.match(a, /checkSecondFactor\(user, body\.code\)/);
  assert.match(a, /Prisma\.DbNull/);
  assert.match(a, /recoveryCodes: codes/);
  assert.doesNotMatch(a, /totpSecret: user\.totpSecret[^,}]*\}\)\);/, "le secret n'est jamais renvoyé après l'activation");
});

test("organisation : règle réservée, garde-fou, réinitialisation encadrée, middleware", () => {
  for (const k of ["two_factor_enabled", "two_factor_disabled", "two_factor_reset", "two_factor_rule_changed"]) assert.ok(isAuditKind(k), k);
  assert.ok(can("owner", "security.manage") && can("admin", "security.manage"));
  assert.ok(!can("editor", "security.manage") && !can("validator", "security.manage") && !can("reader", "security.manage"));
  const s = lire("app/api/agency/security/route.js");
  assert.match(s, /can\(auth\.role, "security\.manage"\)[\s\S]*403/);
  assert.match(s, /enable_yours_first/);
  assert.match(s, /sessionVersion: \{ increment: 1 \}/);
  const r = lire("app/api/agency/team/members/[id]/two-factor/route.js");
  assert.match(r, /canRemove\(auth\.role, member\.role\)/);
  assert.match(r, /id === auth\.userId/);
  assert.match(r, /sessionVersion: \{ increment: 1 \}/);
  assert.match(r, /two_factor_reset/);
  const mw = lire("middleware.js");
  assert.match(mw, /session\?\.mustEnroll2fa && !session\.support[\s\S]*two_factor_required[\s\S]*403/);
  const re = new RegExp(mw.match(/TWO_FACTOR_ALLOWED = \/(.*)\/;/)[1]);
  for (const ok of ["/api/account/two-factor", "/api/auth/me", "/api/auth/logout", "/api/auth/login"]) assert.ok(re.test(ok), ok);
  for (const no of ["/api/drafts", "/api/agency/posts/x", "/api/linkedin/publish", "/api/account", "/api/account/export"]) assert.ok(!re.test(no), no);
  assert.match(lire("app/api/auth/register/route.js"), /createSessionToken\(member\.id, null, await sessionClaimsFor\(member\.id\)\)/);
  assert.match(lire("prisma/schema.prisma"), /requireTwoFactor Boolean @default\(false\)/);
  assert.match(lire("prisma/schema.prisma"), /totpSecret\s+String\?[\s\S]*totpRecovery\s+Json\?/);
});
