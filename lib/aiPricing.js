// Tarification et estimation des coûts IA (pur : aucun accès base ni réseau). Les tarifs sont des HYPOTHÈSES à recaler sur la facturation réelle
// des fournisseurs ; ils se règlent sans redéploiement de code par variables d'environnement (voir .env.example).
// Montants en dollars US ; le plafond quotidien se règle en euros et se convertit avec AI_USD_PER_EUR.

// Tarifs par million de jetons : { in, out }. Reconnus par fragment du nom du modèle ; modèle inconnu = tarif Sonnet (hypothèse prudente).
export const MODEL_PRICES = {
  haiku: { in: 1, out: 5 },
  sonnet: { in: 3, out: 15 },
  opus: { in: 15, out: 75 },
  "text-embedding": { in: 0.02, out: 0 },
};
const DEFAULT_PRICE = MODEL_PRICES.sonnet;

function num(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && v !== "" && v != null ? n : fallback;
}

export function pricingConfig(env = process.env) {
  return {
    usdPerEur: num(env.AI_USD_PER_EUR, 1.1),
    imageUsd: num(env.AI_PRICE_IMAGE_USD, 0.06), // par image générée
    audioCallUsd: num(env.AI_PRICE_AUDIO_CALL_USD, 0.02), // par appel de transcription (durée inconnue côté garde : estimation forfaitaire)
  };
}

export function priceForModel(model) {
  const m = String(model ?? "").toLowerCase();
  for (const key of Object.keys(MODEL_PRICES)) if (m.includes(key)) return MODEL_PRICES[key];
  return DEFAULT_PRICE;
}

// Nature de l'appel, déduite de l'adresse : messages (texte), images, audio, embeddings, autre
export function operationOf(url) {
  const u = String(url ?? "");
  if (/anthropic\.com\/v1\/messages/.test(u)) return "messages";
  if (/openai\.com\/v1\/images/.test(u)) return "images";
  if (/openai\.com\/v1\/audio/.test(u)) return "audio";
  if (/openai\.com\/v1\/embeddings/.test(u)) return "embeddings";
  if (/openai\.com\/v1\/(responses|chat)/.test(u)) return "messages";
  return "autre";
}

export const providerOf = (url) => (/anthropic\.com/.test(String(url)) ? "anthropic" : /openai\.com/.test(String(url)) ? "openai" : "autre");

// Coût réel d'un appel à partir de ce que le fournisseur a renvoyé (usage) : { usd, inputTokens, outputTokens, units }
export function costOf({ operation, model, usage, images = 0 }, cfg = pricingConfig()) {
  const price = priceForModel(model);
  const inputTokens = Math.max(0, Number(usage?.input_tokens ?? usage?.prompt_tokens ?? usage?.total_tokens ?? 0) || 0);
  const outputTokens = Math.max(0, Number(usage?.output_tokens ?? usage?.completion_tokens ?? 0) || 0);
  if (operation === "images") return { usd: images * cfg.imageUsd, inputTokens, outputTokens, units: images };
  if (operation === "audio") return { usd: cfg.audioCallUsd, inputTokens: 0, outputTokens: 0, units: 1 };
  return { usd: (inputTokens / 1e6) * price.in + (outputTokens / 1e6) * price.out, inputTokens, outputTokens, units: 0 };
}

// Estimation PRUDENTE avant l'appel (réservation de budget) : jetons d'entrée estimés d'après la taille de la requête (≈ 3 caractères par
// jeton, volontairement large) et sortie au maximum autorisé. Sert à tenir compte des appels simultanés : chaque appel en cours réserve son pire cas.
export function estimateUsd({ operation, model, bodyChars = 0, maxTokens = 0, images = 1 }, cfg = pricingConfig()) {
  const price = priceForModel(model);
  if (operation === "images") return Math.max(1, images) * cfg.imageUsd;
  if (operation === "audio") return cfg.audioCallUsd;
  const inTok = Math.ceil(bodyChars / 3);
  const outTok = maxTokens > 0 ? maxTokens : 1024;
  return (inTok / 1e6) * price.in + (outTok / 1e6) * price.out;
}

// Rubrique de coût d'une fonctionnalité (route ou tâche) : lecture agrégée du tableau de suivi
export function categoryOf(feature) {
  const f = String(feature ?? "");
  if (!f || f === "automatique" || f.startsWith("/job/")) return "automatique";
  if (/^\/api\/(generate|score|networks\/adapt)/.test(f)) return "génération de posts";
  if (/^\/api\/campaign/.test(f)) return "campagnes";
  if (/^\/api\/(sources|knowledge|datalake|profile\/analyze|repurpose)/.test(f)) return "connaissances et médias";
  if (/^\/api\/(editorial|copilot|coach|stats)/.test(f)) return "recommandations et coach";
  if (/^\/api\/advisor/.test(f)) return "conseiller éditorial";
  if (/^\/api\/(image|media)/.test(f)) return "images";
  if (/^\/api\/chat$/.test(f)) return "assistant public";
  if (/^\/api\/linkedin\/comments|^\/api\/(leads|score\/leads)/.test(f)) return "engagement et prospects";
  return "autre";
}

// Fonctionnalité d'une requête : chemin sans identifiants (ex. /api/events/:id/generate)
export function featureOfPath(pathname) {
  return String(pathname ?? "").split("?")[0].replace(/\/[a-z0-9]{20,}(?=\/|$)/gi, "/:id").slice(0, 120) || "automatique";
}

// Jour comptable (fuseau de Paris), format AAAA-MM-JJ ; mois AAAA-MM
export const dayKey = (d = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(d);
export const monthKey = (d = new Date()) => dayKey(d).slice(0, 7);
