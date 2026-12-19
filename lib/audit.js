import { prisma } from "./db";
import { auditRecord, auditView } from "./auditKinds";

// Écrit un événement du journal d'audit d'une organisation. Ne doit JAMAIS gêner l'action de l'utilisateur : toute erreur est avalée.
export async function recordAudit(event) {
  try {
    const data = auditRecord(event);
    if (!data) return;
    // Adresse de l'auteur gardée dans la trace, pour qu'elle reste lisible si le compte est supprimé
    if (data.actorId && !data.actorEmail) {
      const u = await prisma.user.findUnique({ where: { id: data.actorId }, select: { email: true } });
      data.actorEmail = u?.email ?? null;
    }
    await prisma.auditEvent.create({ data });
  } catch (e) {
    console.error("[audit]", e?.message);
  }
}

// Même chose pour un compte dont on ne connaît que l'identifiant : ne fait rien s'il n'appartient à aucune organisation.
export async function recordAuditForUser(userId, event) {
  try {
    const m = await prisma.agencyMember.findUnique({ where: { userId }, select: { agencyId: true, user: { select: { email: true } } } });
    if (!m) return;
    await recordAudit({ actorId: userId, actorEmail: m.user?.email, ...event, agencyId: m.agencyId });
  } catch (e) {
    console.error("[audit]", e?.message);
  }
}

export async function listAudit(agencyId, { take = 100, before } = {}) {
  const rows = await prisma.auditEvent.findMany({
    where: { agencyId, ...(before ? { createdAt: { lt: new Date(before) } } : {}) },
    orderBy: { createdAt: "desc" },
    take: Math.min(Math.max(Number(take) || 100, 1), 200),
  });
  return rows.map(auditView);
}
