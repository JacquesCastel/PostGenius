import { decryptToken, encryptToken } from "./crypto.js";

// Le jeton Instagram « longue durée » vaut environ 60 jours et ne se renouvelle que s'il a au moins 24 h et n'a pas expiré
// (https://graph.instagram.com/refresh_access_token). Sans renouvellement, la publication s'arrête au bout de deux mois.
const JOUR = 86_400_000;
export const RENOUVELER_DES = 20; // jours restants à partir desquels on renouvelle
const AGE_MINI = 1; // jour : Instagram refuse de renouveler un jeton plus jeune

// Fonction pure : l'état du jeton, pour la tâche de renouvellement et pour l'affichage (« reconnectez votre compte »).
export function etatJeton(expiresAt, now = new Date()) {
  if (!expiresAt) return { etat: "inconnu", joursRestants: null };
  const jours = Math.floor((new Date(expiresAt).getTime() - now.getTime()) / JOUR);
  if (jours < 0) return { etat: "expire", joursRestants: 0 };
  return { etat: jours <= RENOUVELER_DES ? "a_renouveler" : "valide", joursRestants: jours };
}

// Renouvelle le jeton d'un compte. Renvoie { ok, expiresAt?, raison? } ; ne lève jamais. fetchFn et db sont injectables pour les tests.
export async function renouvelerJetonInstagram(compte, { fetchFn = fetch, db, now = new Date() } = {}) {
  try {
    const { etat } = etatJeton(compte.expiresAt, now);
    if (etat === "expire") return { ok: false, raison: "expire" }; // trop tard : la personne doit reconnecter son compte
    if (compte.updatedAt && now.getTime() - new Date(compte.updatedAt).getTime() < AGE_MINI * JOUR) return { ok: false, raison: "trop_recent" };
    const jeton = decryptToken(compte.pageToken);
    if (!jeton) return { ok: false, raison: "jeton_illisible" };
    const res = await fetchFn(`https://graph.instagram.com/refresh_access_token?${new URLSearchParams({ grant_type: "ig_refresh_token", access_token: jeton })}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { ok: false, raison: `refus (${err?.error?.message || res.status})`.slice(0, 200) };
    }
    const { access_token, expires_in } = await res.json();
    if (!access_token || !expires_in) return { ok: false, raison: "réponse incomplète" };
    const expiresAt = new Date(now.getTime() + expires_in * 1000);
    const base = db ?? (await import("./db.js")).prisma;
    await base.instagramAccount.update({ where: { id: compte.id }, data: { pageToken: encryptToken(access_token), expiresAt } });
    return { ok: true, expiresAt };
  } catch (e) {
    return { ok: false, raison: String(e?.message ?? e).slice(0, 200) };
  }
}

let dernierPassage = 0;
// Appelée par le planificateur : au plus une fois par heure, renouvelle les jetons qui expirent dans 20 jours ou moins.
export async function renouvelerJetonsInstagram({ db, fetchFn, now = new Date(), force = false } = {}) {
  if (!force && now.getTime() - dernierPassage < 3_600_000) return { traites: 0, renouveles: 0, echecs: 0 };
  dernierPassage = now.getTime();
  const base = db ?? (await import("./db.js")).prisma;
  const comptes = await base.instagramAccount.findMany({ where: { expiresAt: { not: null, lt: new Date(now.getTime() + RENOUVELER_DES * JOUR) } } });
  let renouveles = 0, echecs = 0;
  for (const c of comptes) {
    const r = await renouvelerJetonInstagram(c, { db: base, fetchFn, now });
    if (r.ok) renouveles++;
    else if (r.raison !== "trop_recent") { echecs++; console.error(`[instagram-jeton] compte ${c.id} : ${r.raison}`); } // pas de nom ni de jeton dans le journal
  }
  return { traites: comptes.length, renouveles, echecs };
}
