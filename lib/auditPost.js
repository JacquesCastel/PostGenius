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

// ---- Qui fait quoi : création, modification, validation demandée (lot 2, tranche 6) ----

// Origine d'un post créé : « manuel » (une personne), ou la source automatique (pilote automatique, campagne, plan de campagne, événement,
// seconde vie, assistant MCP). Sans `actorId`, l'écran du journal affiche « automatique ».
export async function recordPostCreated(accountId, draft, { origine, actorId } = {}) {
  try {
    if (!draft?.id) return;
    await recordAuditForAccount(accountId, { actorId: actorId ?? undefined, kind: "post_created", targetType: "post", targetId: draft.id, meta: { origine: origine ?? "manuel", statut: draft.status ?? null, compte: accountId, ...(await pageOfTarget(accountId, draft.target)) } });
  } catch (e) {
    console.error("[audit]", e?.message);
  }
}

export const EDIT_WINDOW_MS = 30 * 60 * 1000;

// Une modification de texte par personne, par post et par tranche de 30 minutes : pas une ligne à chaque enregistrement automatique.
// Le texte n'est jamais copié dans le journal.
export async function recordPostEdited(accountId, draftId, { actorId, now = Date.now() } = {}) {
  try {
    const recent = await prisma.auditEvent.findFirst({ where: { kind: "post_edited", targetId: draftId, actorId: actorId ?? null, createdAt: { gte: new Date(now - EDIT_WINDOW_MS) } }, select: { id: true } });
    if (recent) return;
    await recordAuditForAccount(accountId, { actorId: actorId ?? undefined, kind: "post_edited", targetType: "post", targetId: draftId, meta: { compte: accountId } });
  } catch (e) {
    console.error("[audit]", e?.message);
  }
}

// Post passé « à valider » à la demande d'une personne (ou parce que son texte a changé alors que la règle de validation est active)
export async function recordReviewRequested(accountId, draftId, { actorId, cause } = {}) {
  try {
    await recordAuditForAccount(accountId, { actorId: actorId ?? undefined, kind: "review_requested", targetType: "post", targetId: draftId, meta: { compte: accountId, ...(cause ? { cause } : {}) } });
  } catch (e) {
    console.error("[audit]", e?.message);
  }
}

// Le pilote automatique éditorial (lib/editorial/autopilot.js) est un fichier gelé : on ne le modifie pas. Ses brouillons sont repérés après
// son passage (automatiques, rattachés à un pilier, sans campagne ni événement) et tracés une seule fois.
export async function recordAutopilotDrafts(since) {
  try {
    const drafts = await prisma.draft.findMany({ where: { auto: true, pillarId: { not: null }, campaignId: null, eventId: null, createdAt: { gte: since } }, select: { id: true, userId: true, status: true, target: true }, take: 200 });
    if (!drafts.length) return;
    const known = new Set((await prisma.auditEvent.findMany({ where: { kind: "post_created", targetId: { in: drafts.map((d) => d.id) } }, select: { targetId: true } })).map((e) => e.targetId));
    for (const d of drafts) if (!known.has(d.id)) await recordPostCreated(d.userId, d, { origine: "pilote automatique" });
  } catch (e) {
    console.error("[audit]", e?.message);
  }
}
