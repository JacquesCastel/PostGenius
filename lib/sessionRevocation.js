import { prisma } from "./db";
import { sessionVersionValid, sessionClaims } from "./accountSecurity";
import { isReadOnlyRole } from "./orgRoles";

// Révocation des sessions (côté Node uniquement : accès base). La version de session du compte est comparée à celle du jeton.
// Lecture mise en cache 20 s par processus pour ne pas ajouter une requête à chaque appel ; le processus qui change la version vide
// son cache aussitôt. Appelée par getSessionData (sessionToken.js), donc par tout le code qui lit la session sous Node.
const VERSION_TTL_MS = 20_000;
const versionCache = (globalThis.__sessionVersions ??= new Map());

async function accountSessionVersion(userId) {
  const hit = versionCache.get(userId);
  if (hit && Date.now() - hit.at < VERSION_TTL_MS) return hit.sv;
  const row = await prisma.user.findUnique({ where: { id: userId }, select: { sessionVersion: true } });
  const sv = row?.sessionVersion ?? 0;
  versionCache.set(userId, { sv, at: Date.now() });
  return sv;
}

export async function isSessionRevoked(data) {
  if (!data?.userId) return false;
  return !sessionVersionValid(data.sv, await accountSessionVersion(data.userId));
}

export function clearSessionVersionCache(userId) {
  versionCache.delete(userId);
}

// Revendications du jeton (version de session, e-mail à confirmer) d'un compte lu en base : pour réémettre un jeton sans les perdre.
export async function sessionClaimsFor(userId) {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { sessionVersion: true, emailVerificationRequired: true, emailVerifiedAt: true, totpEnabledAt: true, agencyMembership: { select: { role: true, agency: { select: { requireTwoFactor: true } } } } } });
  return sessionClaims({ ...u, orgReadOnly: isReadOnlyRole(u?.agencyMembership?.role), orgNeeds2fa: Boolean(u?.agencyMembership?.agency?.requireTwoFactor) && !u?.totpEnabledAt });
}
