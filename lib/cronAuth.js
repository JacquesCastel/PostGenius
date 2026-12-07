import { timingSafeEqual } from "node:crypto";

// Autorisation des routes de tâches planifiées (appelées de l'extérieur : Vercel Cron, cron système…).
// En production, CRON_SECRET est OBLIGATOIRE : sans lui, la route refuse tout (fermée par défaut). Le planificateur interne de
// l'application (instrumentation.js) n'appelle pas ces routes : il continue donc de fonctionner sans ce secret.
// Hors production, l'absence de secret laisse la route ouverte pour faciliter le développement local.
export function cronAuthorized(authorizationHeader, env = process.env) {
  const secret = env.CRON_SECRET;
  if (!secret) return env.NODE_ENV !== "production";
  const given = Buffer.from(String(authorizationHeader ?? ""));
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
