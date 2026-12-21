// Offres / plans Vercéa — source de vérité unique (limites + tarifs).
// Fichier PUR (aucune dépendance serveur) : importable côté client comme serveur.

export const PLANS = {
  essentiel: {
    id: "essentiel",
    name: "Essentiel",
    price: 19,
    postsPerMonth: 15, // quota mensuel de posts générés
    imagesPerMonth: 0, // pas d'images IA
    campaigns: false, // pas d'outil de campagne
    veille: false, // pas de veille connectée
    orgPublish: false, // pas de page entreprise (réservée à Pro et Agence)
    orgStats: false,
    events: false, // pas de module Événements
    scoring: false, // pas de contrôle de forme / optimisation
    knowledgeSources: 5, // sources de la base de connaissances
    voiceMinutesPerMonth: 10, // dictée vocale : minutes transcrites par mois
    mediaMinutesPerMonth: 0, // vidéo et audio de « Seconde vie d'un contenu » (outil réservé à Pro et Agence)
    users: 1, // une personne
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: 49,
    postsPerMonth: null, // illimité
    imagesPerMonth: 50,
    campaigns: true,
    veille: true,
    orgPublish: true, // le profil personnel ET une page entreprise (la première page lue : voir lib/pageComments.js)
    orgStats: true,
    events: false,
    scoring: true, // contrôle de forme + optimisation
    knowledgeSources: 30,
    voiceMinutesPerMonth: 60,
    mediaMinutesPerMonth: 120, // vidéo et audio transcrits pour « Seconde vie d'un contenu »
    users: 1,
  },
  agence: {
    id: "agence",
    name: "Agence",
    price: 129,
    postsPerMonth: null, // illimité
    imagesPerMonth: 100, // par client géré (chaque client est un compte avec son propre quota) ; usage raisonnable
    campaigns: true,
    veille: true,
    orgPublish: true,
    orgStats: true,
    events: true, // module Événements réservé à l'offre Agence
    scoring: true,
    knowledgeSources: 100, // par client géré (la base est propre à chaque compte)
    voiceMinutesPerMonth: 60, // par client géré (chaque client est un compte avec son propre quota)
    mediaMinutesPerMonth: 300, // par client géré
    users: 5, // utilisateurs de l'agence ; au-delà : sur contact (lib/agency.js MAX_AGENCY_MEMBERS)
    clients: 25, // clients gérés ; au-delà : sur contact (lib/agency.js MAX_AGENCY_CLIENTS)
  },
  // Offre Entreprise (149 € par mois, 3 utilisateurs, 5 pages LinkedIn). MASQUÉE : elle n'est pas dans PLAN_IDS, donc ni dans les tarifs publics,
  // ni à l'inscription, ni dans le choix d'abonnement ; l'administration l'attribue à la main (pilotes). Voir docs/entreprise/lot-3-offre-entreprise.md.
  // C'est une organisation (Agency) dont les « pages » sont des comptes gérés : chaque page a ses quotas : images et sources comme l'Agence, dictée et média comme Pro ; support prioritaire inclus.
  entreprise: {
    id: "entreprise",
    name: "Entreprise",
    price: 149,
    postsPerMonth: null, // illimité
    imagesPerMonth: 100, // par page (compte géré), comme Agence
    campaigns: true,
    veille: true,
    orgPublish: true,
    orgStats: true,
    events: true,
    scoring: true,
    knowledgeSources: 100, // par page, comme Agence
    voiceMinutesPerMonth: 60, // par page
    mediaMinutesPerMonth: 120, // par page
    users: 3, // utilisateurs inclus, de n'importe quel rôle (extensions : lot 3, tranches 3 et 5)
    clients: 5, // pages (comptes gérés) incluses ; au-delà : sur contact
    pages: 5, // pages LinkedIn distinctes de l'organisation (voir lib/orgPages.js) ; absent = pas de plafond
  },
};

// Plans choisissables à l'inscription et vendus en ligne (ordre d'affichage). L'offre Entreprise n'y est PAS tant qu'elle n'est pas ouverte.
export const PLAN_IDS = ["essentiel", "pro", "agence"];
// Toutes les offres, de la moins à la plus complète : sert au classement (montée ou descente en gamme), pas à l'affichage
export const ALL_PLAN_IDS = [...PLAN_IDS, "entreprise"];
// Offres qui s'organisent autour d'une organisation (Agency) et de comptes gérés : l'application affiche alors l'espace de l'organisation
export const AGENCY_PLAN_IDS = ["agence", "entreprise"];
export const isAgencyPlan = (id) => AGENCY_PLAN_IDS.includes(id);
export const DEFAULT_PLAN = "pro"; // si inscription sans choix explicite
export const TRIAL_DAYS = 14;

// Facturation annuelle : 9 mois payés sur 12 (3 mois offerts, 25 %)
export const ANNUAL_MONTHS = 9;
export const ANNUAL_OFFER = "3 mois offerts";
export const yearlyPrice = (monthly) => Number(monthly) * ANNUAL_MONTHS;

// Offre vendue en ligne (inscription, paiement) : jamais l'offre masquée. `isPlanId` reste pour l'administration, qui peut attribuer l'Entreprise.
// Interrupteur d'ouverture de l'achat en ligne de l'offre Entreprise : ENTREPRISE_EN_VENTE=1 sur le serveur (éteint par défaut).
// Allumé : l'offre devient visible sur /tarifs, choisissable à l'inscription et payable. Éteint : seule l'administration peut l'attribuer.
export const entrepriseEnVente = (env = process.env) => String(env.ENTREPRISE_EN_VENTE ?? "").trim() === "1";
// Offres affichées publiquement (tarifs, textes, comparatif) : les trois offres, plus l'Entreprise quand son achat en ligne est ouvert
export const publicPlanIds = (env = process.env) => (entrepriseEnVente(env) ? [...PLAN_IDS, "entreprise"] : PLAN_IDS);
export const isPublicPlanId = (id, env = process.env) => PLAN_IDS.includes(id) || (id === "entreprise" && entrepriseEnVente(env));

export function isPlanId(id) {
  return Object.prototype.hasOwnProperty.call(PLANS, id);
}

export function planOf(user) {
  const base = PLANS[user?.plan] || PLANS[DEFAULT_PLAN];
  // `limits` (renvoyé par /api/auth/me) : limites effectives du compte, modifiées par l'administration ou par l'agence
  return user?.limits ? { ...base, ...user.limits } : base;
}

export function planLabel(id) {
  return PLANS[id]?.name || id;
}

// null = illimité
export function postsLimit(user) {
  return planOf(user).postsPerMonth;
}
export function knowledgeLimit(user) {
  return planOf(user).knowledgeSources ?? 0;
}
export function imagesLimit(user) {
  return planOf(user).imagesPerMonth;
}

// feature ∈ campaigns | veille | orgPublish | orgStats
export function planAllows(user, feature) {
  return Boolean(planOf(user)[feature]);
}

// Jours d'essai restants (null si pas d'essai en cours)
export function trialDaysLeft(user) {
  if (!user?.trialEndsAt) return null;
  const days = Math.ceil((new Date(user.trialEndsAt).getTime() - Date.now()) / 86400000);
  return days > 0 ? days : 0;
}

// État d'accès : "active" (abonné) | "past_due" (impayé, tolérance) | "trial" | "expired"
export function accessState(user) {
  const status = user?.subscriptionStatus;
  if (status === "active" || status === "trialing") return "active";
  if (status === "past_due") return "past_due"; // tolérance le temps de régulariser
  // Pas de date d'essai connue (comptes historiques) → on ne bloque pas
  if (!user?.trialEndsAt) return "trial";
  const left = trialDaysLeft(user);
  if (left != null && left > 0) return "trial";
  return "expired";
}

// Accès autorisé tant que l'essai court OU qu'un abonnement est vivant
export function hasActiveAccess(user) {
  return accessState(user) !== "expired";
}

// Nature d'un changement d'offre (pour l'abonné qui a déjà un abonnement vivant) :
//   "upgrade"   : offre supérieure, ou passage du mensuel à l'annuel → effet immédiat, différence facturée au prorata
//   "downgrade" : offre inférieure, ou passage de l'annuel au mensuel → effet à la fin de la période déjà payée
//   "same"      : déjà cette offre et cette périodicité
export function changeKind(from, to) {
  const a = ALL_PLAN_IDS.indexOf(from.plan);
  const b = ALL_PLAN_IDS.indexOf(to.plan);
  if (a !== b) return b > a ? "upgrade" : "downgrade";
  if (from.interval === to.interval) return "same";
  return to.interval === "year" ? "upgrade" : "downgrade";
}

// Ce que l'on perd (clés lisibles) en passant de l'offre `from` à l'offre `to`
export function lostFeatures(fromId, toId) {
  const a = PLANS[fromId];
  const b = PLANS[toId];
  if (!a || !b) return [];
  const out = [];
  const flag = (key, label) => { if (a[key] && !b[key]) out.push(label); };
  flag("campaigns", "l'outil de campagne");
  flag("veille", "la veille connectée");
  flag("scoring", "le contrôle de forme");
  flag("orgPublish", "la publication sur page entreprise");
  flag("orgStats", "les statistiques de page");
  flag("events", "le module Événements");
  if (a.postsPerMonth == null && b.postsPerMonth != null) out.push(`les posts illimités (${b.postsPerMonth} par mois)`);
  if ((a.imagesPerMonth ?? Infinity) > (b.imagesPerMonth ?? 0) && b.imagesPerMonth !== a.imagesPerMonth) {
    out.push(b.imagesPerMonth === 0 ? "les images IA" : `une partie des images IA (${b.imagesPerMonth} par mois)`);
  }
  if ((a.knowledgeSources ?? 0) > (b.knowledgeSources ?? 0)) out.push(`des sources de connaissances (${b.knowledgeSources} au lieu de ${a.knowledgeSources})`);
  return out;
}

// Première offre (Essentiel < Pro < Agence) qui inclut la fonction `feature` (clé de PLANS : campaigns, veille, scoring, orgPublish, orgStats, events), ou null
export function planWith(feature) {
  return PLAN_IDS.find((id) => Boolean(PLANS[id][feature])) ?? null;
}

// Ce que l'on gagne en passant de l'offre `fromId` à l'offre `toId` (phrases courtes, pour une fiche d'offre)
export function gainedFeatures(fromId, toId) {
  const a = PLANS[fromId];
  const b = PLANS[toId];
  if (!a || !b) return [];
  const out = [];
  const flag = (key, label) => { if (b[key] && !a[key]) out.push(label); };
  if (a.postsPerMonth != null && b.postsPerMonth == null) out.push("Posts illimités");
  if ((b.imagesPerMonth ?? Infinity) > (a.imagesPerMonth ?? 0)) out.push(b.imagesPerMonth == null ? "Images IA illimitées" : a.imagesPerMonth === 0 ? `Images IA (${b.imagesPerMonth} par mois)` : `Images IA : ${b.imagesPerMonth} par mois au lieu de ${a.imagesPerMonth}`);
  flag("scoring", "Contrôle de forme et réécriture");
  flag("campaigns", "Campagnes guidées par l'IA");
  flag("veille", "Veille connectée et inspirations");
  flag("orgPublish", "Publication sur page entreprise");
  flag("orgStats", "Statistiques de page");
  flag("events", "Module Événements");
  if ((b.knowledgeSources ?? 0) > (a.knowledgeSources ?? 0)) out.push(`${b.knowledgeSources} sources de connaissances au lieu de ${a.knowledgeSources}`);
  if (toId === "agence" && fromId !== "agence") out.push("Support prioritaire");
  return out;
}

// Offre supérieure la plus proche qui lève une limite (kind : "posts" | "images" | "knowledge"), ou null s'il n'y en a pas
export function upgradeTarget(planId, kind) {
  const from = PLANS[planId] ?? PLANS[DEFAULT_PLAN];
  const better = (to) => {
    if (kind === "posts") return to.postsPerMonth == null && from.postsPerMonth != null;
    if (kind === "images") return from.imagesPerMonth != null && (to.imagesPerMonth == null || to.imagesPerMonth > from.imagesPerMonth);
    return (to.knowledgeSources ?? 0) > (from.knowledgeSources ?? 0);
  };
  const start = ALL_PLAN_IDS.indexOf(from.id) + 1;
  return PLAN_IDS.slice(start).find((id) => better(PLANS[id])) ?? null;
}
