import { prisma } from "./db";
import { isValidated } from "./internalReviewCore";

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
  const agencyId = await agencyIdOfAccount(userId);
  if (!agencyId) return false;
  const ag = await prisma.agency.findUnique({ where: { id: agencyId }, select: { requireInternalReview: true } });
  return Boolean(ag?.requireInternalReview);
}

export const REVIEW_REQUIRED_MESSAGE = "Votre organisation exige une validation avant publication : ce post doit d'abord être validé par une personne habilitée.";

// Renvoie un message d'erreur si le post ne peut pas partir, sinon null.
export async function publicationBlocked(draft) {
  if (!draft) return null;
  if (!(await reviewRequiredFor(draft.userId))) return null;
  return isValidated(draft) ? null : REVIEW_REQUIRED_MESSAGE;
}
