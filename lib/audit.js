import { prisma } from "./db";
import { auditRecord, auditView, auditWhere, peopleRows } from "./auditKinds";
import { getSessionData } from "./sessionToken";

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

// Organisation d'un compte géré (client d'une agence) ou d'un membre. Nul si le compte est indépendant.
export async function agencyOfAccount(accountId) {
  const u = await prisma.user.findUnique({ where: { id: accountId }, select: { agencyId: true } }).catch(() => null);
  if (u?.agencyId) return u.agencyId;
  const m = await prisma.agencyMember.findUnique({ where: { userId: accountId }, select: { agencyId: true } }).catch(() => null);
  return m?.agencyId ?? null;
}

// Événement sur le compte d'un client géré ou d'un membre. L'auteur est la personne réellement connectée (jamais le client impersonné) ;
// `actorId` absent = action automatique (planificateur). Ne fait rien si le compte n'a pas d'organisation.
export async function recordAuditForAccount(accountId, event) {
  try {
    const agencyId = await agencyOfAccount(accountId);
    if (!agencyId) return;
    await recordAudit({ ...event, agencyId });
  } catch (e) {
    console.error("[audit]", e?.message);
  }
}

// Personne réellement connectée (en mode agence, le compte effectif est le client ; la personne est `userId` de la session)
export async function sessionActorId(req) {
  try { return (await getSessionData(req))?.userId ?? null; } catch { return null; }
}

export async function listAudit(agencyId, { take = 100, before, filters = {} } = {}) {
  const rows = await prisma.auditEvent.findMany({
    where: auditWhere(agencyId, filters, before),
    orderBy: { createdAt: "desc" },
    take: Math.min(Math.max(Number(take) || 100, 1), 5000),
  });
  return rows.map(auditView);
}

// Compteurs par personne sur la période et les filtres demandés (regroupement fait par la base, pas en mémoire)
export async function auditByPerson(agencyId, filters = {}) {
  const groups = await prisma.auditEvent.groupBy({ by: ["actorEmail", "kind"], where: auditWhere(agencyId, filters), _count: { _all: true }, _max: { createdAt: true } });
  return peopleRows(groups.map((g) => ({ actorEmail: g.actorEmail, kind: g.kind, count: g._count._all, last: g._max.createdAt })));
}
