import { recordAuditForAccount } from "./audit";
import { validApprovals } from "./reviewWorkflowCore";
import { prisma } from "./db";

// Page ou profil visé par un post : { urn, nom } pour une page LinkedIn, « profil » ou « instagram » sinon. Le nom est gardé dans la trace
// (la page peut être renommée ou déconnectée plus tard). Ne lève jamais d'erreur.
export async function pageOfTarget(userId, target) {
  const t = !target || target === "person" ? "person" : String(target);
  if (t === "person") return { cible: "profil" };
  if (t === "instagram") return { cible: "instagram" };
  try {
    const acc = await prisma.linkedInAccount.findUnique({ where: { userId }, select: { orgUrn: true, orgName: true, orgAccounts: true } });
    let list = [];
    try { const l = JSON.parse(acc?.orgAccounts ?? "[]"); if (Array.isArray(l)) list = l; } catch { /* liste illisible */ }
    const hit = list.find((o) => o?.urn === t) ?? (acc?.orgUrn === t ? { urn: t, name: acc.orgName } : null);
    return { cible: "page", page: t, pageNom: hit?.name ?? null };
  } catch {
    return { cible: "page", page: t, pageNom: null };
  }
}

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
    await recordAuditForAccount(draft.userId, { actorId: actorId ?? undefined, kind: "post_published", targetType: "post", targetId: draft.id, meta: { par: how, validateurs: validators, compte: draft.userId, ...(await pageOfTarget(draft.userId, draft.target)) } });
  } catch (e) {
    console.error("[audit]", e?.message);
  }
}
