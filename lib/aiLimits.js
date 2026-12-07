import { rateLimit } from "./ratelimit.js";

// Limites de débit de la génération IA, par espace (utilisateur effectif). Elles protègent les coûts et l'abus : elles sont DISTINCTES
// des quotas commerciaux des offres (lib/plans.js), qu'elles ne remplacent pas et ne modifient pas.
// Valeurs provisoires de la phase pilote : 10 requêtes par minute et 100 par jour. Réglables sans redéploiement de code :
//   GEN_LIMIT_PER_MIN, GEN_LIMIT_PER_DAY   (0 ou valeur invalide = valeur par défaut ; GEN_LIMITS_OFF=1 désactive, à réserver aux tests)
export const GEN_DEFAULTS = { perMin: 10, perDay: 100 };

function intEnv(v, fallback) {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

export function genLimitConfig(env = process.env) {
  return {
    off: env.GEN_LIMITS_OFF === "1",
    perMin: intEnv(env.GEN_LIMIT_PER_MIN, GEN_DEFAULTS.perMin),
    perDay: intEnv(env.GEN_LIMIT_PER_DAY, GEN_DEFAULTS.perDay),
  };
}

// → { ok: true } ou { ok: false, scope: "minute" | "jour", retryAfter: secondes, error }
export function checkGenerationLimit(userId, env = process.env) {
  const cfg = genLimitConfig(env);
  if (cfg.off || !userId) return { ok: true };
  if (!rateLimit(`gen-min:${userId}`, { limit: cfg.perMin, windowMs: 60_000 })) {
    return { ok: false, scope: "minute", retryAfter: 60, error: "Trop de générations en peu de temps. Patientez une minute avant de relancer." };
  }
  if (!rateLimit(`gen-day:${userId}`, { limit: cfg.perDay, windowMs: 86_400_000 })) {
    return { ok: false, scope: "jour", retryAfter: 3600, error: "Limite quotidienne de générations atteinte pour cet espace. Elle se libère progressivement dans les 24 heures." };
  }
  return { ok: true };
}

// Routes qui déclenchent une génération IA à la demande d'une personne (toutes en POST). Les limites s'appliquent ICI, au middleware,
// en un seul point : le fichier app/api/generate/route.js fait partie du moteur « gelé » dont l'empreinte est publiée avec la démonstration
// éditoriale (docs/demo-editoriale-gel.md) et ne doit pas être modifié pour cela.
export const GENERATION_ROUTES = [
  /^\/api\/generate(\/(source|context|explain))?$/,
  /^\/api\/score(\/rewrite)?$/,
  /^\/api\/networks\/adapt$/,
  /^\/api\/campaign\/(brief|outline|questions)$/,
  /^\/api\/profile\/analyze$/,
  /^\/api\/(image|media)\/generate$/,
  /^\/api\/sources\/suggest$/,
  /^\/api\/linkedin\/comments\/suggest$/,
  /^\/api\/events\/[^/]+\/(generate|photo)$/,
];

export const isGenerationRoute = (pathname) => GENERATION_ROUTES.some((re) => re.test(pathname));

// Pour le middleware : null si la requête peut continuer, sinon { status, body, headers } à renvoyer.
// session = { userId, clientId } (jeton déjà vérifié) ou null.
export function generationGate(pathname, method, session, env = process.env) {
  if (method !== "POST" || !isGenerationRoute(pathname)) return null;
  if (!session?.userId) return { status: 401, body: { error: "Non connecté.", code: "auth_required" }, headers: {} };
  const r = checkGenerationLimit(session.clientId ?? session.userId, env);
  if (r.ok) return null;
  return { status: 429, body: { error: r.error, code: "rate_limited", scope: r.scope }, headers: { "Retry-After": String(r.retryAfter) } };
}
