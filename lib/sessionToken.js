import { SignJWT, jwtVerify } from "jose";

// Sessions : JWT signé, stocké en cookie httpOnly "session".
// AUTH_SECRET doit être défini en production (openssl rand -hex 32).

// Vérification paresseuse : on ne bloque qu'à l'utilisation réelle (runtime),
// pas au build (où les secrets ne sont pas encore injectés, ex. Docker).
let _secret = null;
function secret() {
  if (_secret) return _secret;
  if (!process.env.AUTH_SECRET && process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET manquant (obligatoire en production) — générer avec : openssl rand -hex 32");
  }
  _secret = new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret-a-changer-en-production");
  return _secret;
}

export const SESSION_COOKIE = "session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 jours

// clientId : si défini, l'agence impersonne ce client
// support : vue support d'un admin sur un compte client — LECTURE SEULE
// (appliquée par middleware.js) et de courte durée.
export const SUPPORT_MAX_AGE = 60 * 60 * 2; // 2 heures

// sv : version de session du compte (révocation au changement de mot de passe, vérifiée côté Node dans lib/session.js)
// ro : rôle en lecture seule dans une organisation (lib/orgRoles.js)
// unv : adresse e-mail pas encore confirmée → le middleware refuse toute modification en attendant (lecture seule)
export async function createSessionToken(userId, clientId = null, { support = false, sv = 0, unverified = false, readOnly = false, mustEnroll2fa = false } = {}) {
  const payload = { uid: userId };
  if (sv) payload.sv = sv;
  if (unverified) payload.unv = 1;
  if (mustEnroll2fa) payload.tf = 1; // double authentification imposée par l'organisation et pas encore activée : rien d'autre que l'activation (middleware.js)
  if (readOnly) payload.ro = 1; // rôle lecteur ou validateur dans une organisation : lecture seule (middleware.js)
  if (clientId) payload.cid = clientId;
  if (clientId && support) payload.sup = 1;
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(support ? "2h" : "30d")
    .sign(secret());
}

// Renvoie { userId, clientId, support, sv, unverified } — userId = compte réel, clientId = client impersonné (ou null),
// support = vue support en lecture seule
export async function getSessionData(req) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const data = { userId: payload.uid ?? null, clientId: payload.cid ?? null, support: payload.sup === 1, sv: payload.sv ?? 0, unverified: payload.unv === 1, readOnly: payload.ro === 1, mustEnroll2fa: payload.tf === 1 };
    // Révocation (changement de mot de passe) : vérifiée sous Node seulement ; le middleware (edge) n'a pas accès à la base.
    // Le test sur NEXT_RUNTIME est remplacé à la compilation : le code base n'entre pas dans le bundle edge.
    if (process.env.NEXT_RUNTIME === "nodejs" && data.userId) {
      const { isSessionRevoked } = await import("./sessionRevocation");
      if (await isSessionRevoked(data)) return null;
    }
    return data;
  } catch {
    return null;
  }
}

// Lit un jeton déjà extrait du cookie (sans contrôle de révocation) : pour le garde IA, qui attribue un coût à un espace (lib/aiLedger.js).
export async function sessionFromToken(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return { userId: payload.uid ?? null, clientId: payload.cid ?? null };
  } catch {
    return null;
  }
}

// Renvoie l'id utilisateur réel (agence ou utilisateur solo), ou null

// Routes qui restent utilisables tant que l'adresse e-mail n'est pas confirmée (connexion, déconnexion, renvoi et confirmation du lien).
// Ici (et non dans accountSecurity.js) : le middleware tourne en runtime edge, sans node:crypto.
export const UNVERIFIED_ALLOWED = /^\/api\/auth\//;

// Défi de double authentification : jeton à courte durée (5 min) remis après un mot de passe correct, à rendre avec le code.
// Il porte `cuid` et non `uid` : ce n'est PAS une session, un cookie « session » qui le contiendrait est refusé.
export async function createTwoFactorChallenge(userId) {
  return await new SignJWT({ cuid: userId, ch: "2fa" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("5m").sign(secret());
}
export async function readTwoFactorChallenge(token) {
  try {
    const { payload } = await jwtVerify(String(token ?? ""), secret());
    return payload.ch === "2fa" && payload.cuid ? String(payload.cuid) : null;
  } catch {
    return null;
  }
}
