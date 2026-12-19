import Stripe from "stripe";

// Client Stripe (initialisation paresseuse — pas de clé requise au build).
let _stripe = null;
export function stripe() {
  if (_stripe) return _stripe;
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY manquant");
  // STRIPE_API_HOST / PORT / PROTOCOL : pointer le SDK vers un simulateur (tests) ; absents en production
  const host = process.env.STRIPE_API_HOST;
  _stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2024-06-20",
    ...(host ? { host, port: process.env.STRIPE_API_PORT || "443", protocol: process.env.STRIPE_API_PROTOCOL || "https" } : {}),
  });
  return _stripe;
}

export function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

// URL publique de l'app (pour les redirections Checkout / portail)
export function appUrl() {
  return (process.env.APP_URL || "https://vercea.app").replace(/\/$/, "");
}

// Correspondance plan × intervalle → variable d'env contenant le price ID Stripe
const PRICE_ENV = {
  essentiel: { month: "STRIPE_PRICE_ESSENTIEL_MONTH", year: "STRIPE_PRICE_ESSENTIEL_YEAR" },
  pro: { month: "STRIPE_PRICE_PRO_MONTH", year: "STRIPE_PRICE_PRO_YEAR" },
  agence: { month: "STRIPE_PRICE_AGENCE_MONTH", year: "STRIPE_PRICE_AGENCE_YEAR" },
  entreprise: { month: "STRIPE_PRICE_ENTREPRISE_MONTH", year: "STRIPE_PRICE_ENTREPRISE_YEAR" }, // offre non publique : attribuée par l'administration (voir checkout)
};

// price ID Stripe pour un plan + intervalle ("month" | "year")
export function priceIdFor(plan, interval) {
  const itv = interval === "year" ? "year" : "month";
  const key = PRICE_ENV[plan]?.[itv];
  return key ? process.env[key] || null : null;
}

// Anciens tarifs encore souscrits (après un changement de prix, les abonnés gardent leur ancien price ID) :
// STRIPE_LEGACY_PRICES="price_xxx:essentiel:month,price_yyy:pro:year" — chaque entrée reste reconnue comme son plan.
function legacyPlanFromPriceId(priceId) {
  for (const entry of String(process.env.STRIPE_LEGACY_PRICES ?? "").split(",")) {
    const [id, plan, interval] = entry.trim().split(":");
    if (id && id === priceId && PRICE_ENV[plan] && (interval === "month" || interval === "year")) return { plan, interval };
  }
  return null;
}

// Retrouve { plan, interval } à partir d'un price ID (pour les webhooks)
export function planFromPriceId(priceId) {
  for (const plan of Object.keys(PRICE_ENV)) {
    for (const interval of ["month", "year"]) {
      const val = process.env[PRICE_ENV[plan][interval]];
      if (val && val === priceId) return { plan, interval };
    }
  }
  return legacyPlanFromPriceId(priceId);
}
