import crypto from "node:crypto";

// Validation interne d'un post d'organisation : fonctions pures, testées dans scripts/internal-review.test.mjs.
// Un post est « validé » si une personne habilitée l'a approuvé et que son texte n'a pas changé depuis (empreinte), ou si le client
// final l'a validé depuis son lien (circuit existant des agences).

export const textHash = (text) => crypto.createHash("sha256").update(String(text ?? "").trim()).digest("hex").slice(0, 32);

export function isValidated(draft) {
  if (!draft) return false;
  if (draft.reviewState === "approved" && draft.reviewedTextHash && draft.reviewedTextHash === textHash(draft.text)) return true;
  return Boolean(draft.clientApprovedAt);
}

// État affichable : not_required | approved | changes | pending | stale (approuvé, puis modifié : à revalider)
export function reviewStatus(draft, required) {
  if (!required) return "not_required";
  if (isValidated(draft)) return "approved";
  if (draft?.reviewState === "changes") return "changes";
  if (draft?.reviewState === "approved") return "stale";
  return "pending";
}

export const blocksPublication = (draft, required) => Boolean(required) && !isValidated(draft);

// Champs à écrire quand quelqu'un valide, demande une modification, ou quand le texte change
export function approvalFields(draft, reviewerId, now = new Date()) {
  return { reviewState: "approved", reviewedById: reviewerId, reviewedAt: now, reviewNote: null, reviewedTextHash: textHash(draft.text) };
}
export function changesFields(note, reviewerId, now = new Date()) {
  return { reviewState: "changes", reviewedById: reviewerId, reviewedAt: now, reviewNote: String(note).trim().slice(0, 1000), reviewedTextHash: null };
}
export const resetFields = () => ({ reviewState: null, reviewedById: null, reviewedAt: null, reviewNote: null, reviewedTextHash: null });

export const REVIEW_NOTE_MAX = 1000;
