import { recordAuditForAccount } from "./audit";
import { validApprovals } from "./reviewWorkflowCore";
import { prisma } from "./db";

// Qui a validé ce post ? Les personnes du circuit (approbations valables sur le texte publié), sinon la personne de la validation simple.
// Adresses lues au moment de la publication et gardées dans la trace : elles restent lisibles si un compte est supprimé.
export async function validatorsOf(draft) {
  const ids = new Set(validApprovals(draft).map((a) => a.by));
  if (!ids.size && draft?.reviewState === "approved" && draft.reviewedById) ids.add(draft.reviewedById);
  if (!ids.size) return [];
  const users = await prisma.user.findMany({ where: { id: { in: [...ids] } }, select: { email: true } });
  return users.map((u) => u.email).filter(Boolean);
}

// Publication d'un post (par le planificateur ou à la main) : l'événement garde la liste des validateurs.
// Ne gêne jamais la publication : toute erreur est avalée.
export async function recordPublicationAudit(draft, how, actorId) {
  try {
    const validators = await validatorsOf(draft);
    await recordAuditForAccount(draft.userId, { actorId: actorId ?? undefined, kind: "post_published", targetType: "post", targetId: draft.id, meta: { par: how, validateurs: validators, compte: draft.userId } });
  } catch (e) {
    console.error("[audit]", e?.message);
  }
}
