import crypto from "crypto";
import { evaluate, isExternalStep } from "./reviewWorkflowCore.js";

// Validation par une personne extérieure à l'organisation (avocat, conseil…), depuis un lien privé sans compte. Fonctions pures.

export const LINK_VALID_DAYS = 30; // durée de validité d'un lien, renouvelable par l'organisation
export const MAX_EXTERNAL_REVIEWERS = 20; // personnes extérieures actives par organisation
export const COMMENT_MAX = 1000;

export const newExternalToken = () => crypto.randomBytes(32).toString("hex"); // 64 caractères hexadécimaux
export const isExternalToken = (t) => /^[a-f0-9]{64}$/.test(String(t ?? ""));
export const expiryFrom = (now = new Date()) => new Date(now.getTime() + LINK_VALID_DAYS * 86400000);

// Le lien fonctionne-t-il ? (existe, non révoqué, non expiré)
export function linkState(reviewer, now = new Date()) {
  if (!reviewer) return "unknown";
  if (reviewer.revokedAt) return "revoked";
  if (reviewer.expiresAt && new Date(reviewer.expiresAt) <= now) return "expired";
  return "active";
}

// L'étape en cours de ce post est-elle confiée à cette personne ? Renvoie l'étape, sinon null.
export function stepFor(workflow, draft, reviewerId) {
  if (!workflow || !reviewerId) return null;
  const ev = evaluate(workflow, draft);
  const step = ev.current?.step;
  return step && isExternalStep(step) && step.externalId === reviewerId ? { step, ev } : null;
}

export const validEmail = (e) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(String(e ?? "").trim());
