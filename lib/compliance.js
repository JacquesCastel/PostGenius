import { COMPLIANCE_VALIDATIONS } from "./complianceRegistry.js";

// Fonctions dont la conformité aux conditions des plateformes (LinkedIn : API Terms, Developer AI Policy, Restricted Uses of LinkedIn
// Marketing APIs and Data) n'est pas démontrée. Elles sont DÉSACTIVÉES PAR DÉFAUT. Réactivation = les deux conditions à la fois :
//   1. une validation documentée complète dans lib/complianceRegistry.js (qui, quand, sur quelle preuve, quel document) ;
//   2. le réglage serveur COMPLIANCE_FEATURES (liste d'identifiants séparés par des virgules).
// Module pur (utilisable au middleware, sans accès base ni fichier).

export const RISK_FEATURES = {
  lead_scoring: {
    label: "Qualification de prospects",
    routes: [{ method: "POST", re: /^\/api\/leads\/score$/ }, { method: "POST", re: /^\/api\/leads\/[^/]+\/approach$/ }],
    capture: true, // l'enregistrement automatique des commentateurs d'une page en « leads » est coupé aussi
    why: "Enregistrement de commentateurs de page (nom, poste, commentaire) issus de LinkedIn pour les noter par règles fixes (sans IA, aucune donnée tierce transmise) et proposer un message d'approche à partir d'un modèle. Conservation 24 h / 48 h.",
  },
  comment_reply_ai: {
    label: "Génération de réponses aux commentaires de tiers",
    routes: [{ method: "POST", re: /^\/api\/linkedin\/comments\/suggest$/ }],
    why: "Texte écrit par des tiers sur LinkedIn envoyé à un modèle d'IA pour produire des réponses.",
  },
  auto_engagement: {
    label: "Engagement sur des publications de tiers (commentaires, réactions)",
    routes: [{ method: "POST", re: /^\/api\/linkedin\/engage$/ }],
    why: "Commentaires et réactions publiés au nom du profil sur n'importe quel post LinkedIn : risque de qualification en activité automatisée.",
  },
};

const REQUIRED = ["feature", "validatedBy", "validatedAt", "reference", "evidence"];

export function validationFor(feature, registry = COMPLIANCE_VALIDATIONS) {
  return registry.find((v) => v && v.feature === feature && REQUIRED.every((k) => typeof v[k] === "string" && v[k].trim().length > 0) && !Number.isNaN(Date.parse(v.validatedAt))) ?? null;
}

export function enabledList(env = process.env) {
  return String(env.COMPLIANCE_FEATURES ?? "").split(",").map((s) => s.trim()).filter(Boolean);
}

export function featureEnabled(feature, env = process.env, registry = COMPLIANCE_VALIDATIONS) {
  return Boolean(RISK_FEATURES[feature]) && enabledList(env).includes(feature) && validationFor(feature, registry) !== null;
}

export function featureStatus(feature, env = process.env, registry = COMPLIANCE_VALIDATIONS) {
  const f = RISK_FEATURES[feature];
  const validation = validationFor(feature, registry);
  const requested = enabledList(env).includes(feature);
  return { feature, label: f.label, why: f.why, validated: validation !== null, requestedByServer: requested, enabled: validation !== null && requested, validation };
}

// → null (laisser passer) ou { status, body }
export function complianceGate(pathname, method, env = process.env, registry = COMPLIANCE_VALIDATIONS) {
  for (const [id, f] of Object.entries(RISK_FEATURES)) {
    if (!f.routes.some((r) => r.method === method && r.re.test(pathname))) continue;
    if (featureEnabled(id, env, registry)) return null;
    return {
      status: 403,
      body: { error: `Fonction désactivée : « ${f.label} » n'est pas activée tant que sa conformité aux conditions de LinkedIn n'est pas validée par écrit.`, code: "feature_disabled", feature: id },
    };
  }
  return null;
}
