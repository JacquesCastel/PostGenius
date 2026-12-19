import crypto from "node:crypto";

// Sécurité du compte (phase 2) : confirmation d'adresse e-mail et version de session. Fonctions pures, testées dans scripts/account-security.test.mjs.

export const EMAIL_VERIFY_TTL_MS = 48 * 3600 * 1000;

// Un compte doit confirmer son adresse s'il a été créé par inscription libre et ne l'a pas encore fait.
export function needsEmailVerification(user) {
  return Boolean(user?.emailVerificationRequired && !user?.emailVerifiedAt);
}

// Revendications à graver dans le jeton de session d'un compte
export function sessionClaims(user) {
  return { sv: user?.sessionVersion ?? 0, unverified: needsEmailVerification(user), readOnly: Boolean(user?.orgReadOnly), mustEnroll2fa: Boolean(user?.orgNeeds2fa) };
}

export function newVerificationToken() {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, tokenHash: hashToken(token) };
}

export function hashToken(token) {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
}

// Un jeton de session reste valable tant que sa version est celle du compte (ou plus récente).
export function sessionVersionValid(tokenSv, accountSv) {
  return (tokenSv ?? 0) >= (accountSv ?? 0);
}
