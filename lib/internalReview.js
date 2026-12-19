import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { isValidated, resetFields } from "./internalReviewCore";
import { normalizeWorkflow } from "./reviewWorkflowCore";
import { normalizeCircuits, ruleForAccount } from "./reviewCircuitsCore";

// Validation interne : lecture de la règle d'une organisation et garde de publication. Voir lib/internalReviewCore.js pour la logique pure.

// Organisation concernée par un compte : celle qui GÈRE ce compte (compte client, page). Les comptes personnels des membres ne sont pas concernés :
// personne ne pourrait les relire dans la file « À traiter », la règle les enfermerait.
export async function agencyIdOfAccount(userId) {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { agencyId: true } });
  return u?.agencyId ?? null;
}

// La règle « aucun post sans validation » s'applique-t-elle aux posts de ce compte ?
// Une erreur de lecture n'est PAS avalée : l'appelant décide (le planificateur laisse le post pour la minute suivante, une route répond 500).
export async function reviewRequiredFor(userId) {
  return (await reviewRuleFor(userId)).required;
}

// Règle complète d'un compte : { required, workflow } (workflow nul = validation simple en une étape ; un circuit illisible en base est ignoré)
export async function reviewRuleFor(userId) {
  const agencyId = await agencyIdOfAccount(userId);
  if (!agencyId) return { required: false, workflow: null, agencyId: null };
  // Le circuit propre au compte (page ou voix) l'emporte sur le circuit par défaut de l'organisation
  const { circuits, ...rest } = await reviewRuleOfAgency(agencyId);
  return { ...ruleForAccount({ ...rest, circuits }, userId), agencyId };
}
export async function reviewRuleOfAgency(agencyId) {
  const ag = await prisma.agency.findUnique({ where: { id: agencyId }, select: { requireInternalReview: true, reviewWorkflow: true, reviewCircuits: true } });
  const wf = ag?.reviewWorkflow ? normalizeWorkflow(ag.reviewWorkflow).workflow ?? null : null;
  return { required: Boolean(ag?.requireInternalReview), workflow: wf, circuits: normalizeCircuits(ag?.reviewCircuits) };
}

export const REVIEW_REQUIRED_MESSAGE = "Votre organisation exige une validation avant publication : ce post doit d'abord être validé par une personne habilitée.";

// Renvoie un message d'erreur si le post ne peut pas partir, sinon null.
export async function publicationBlocked(draft) {
  if (!draft) return null;
  const rule = await reviewRuleFor(draft.userId);
  if (!rule.required) return null;
  return isValidated(draft, rule.workflow) ? null : REVIEW_REQUIRED_MESSAGE;
}

// Remise à zéro de la validation d'un post (texte modifié) : champs simples + avancement dans le circuit (colonne JSON : Prisma.DbNull, pas null)
export const resetFieldsDb = () => ({ ...resetFields(), reviewFlow: Prisma.DbNull });
export const clearFlowDb = () => Prisma.DbNull;
