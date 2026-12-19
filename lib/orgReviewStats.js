import { prisma } from "./db";
import { periodOf } from "./orgDashboardCore";
import { summarizeReviewStats, REVIEW_KINDS } from "./orgReviewStatsCore";
import { reviewRuleOfAgency } from "./internalReview";

// Lit les posts et le journal d'audit de l'organisation, puis calcule les statistiques du circuit de validation. Même périmètre que le
// tableau de bord de l'organisation (comptes gérés visibles et voix des membres).
export async function loadReviewStats({ agencyId, clientWhere = {}, restrictedUserId = null, days, page = null, now = new Date() }) {
  const clients = await prisma.user.findMany({ where: { agencyId, ...clientWhere }, select: { id: true, name: true, email: true } });
  const members = await prisma.agencyMember.findMany({ where: { agencyId, ...(restrictedUserId ? { userId: restrictedUserId } : {}) }, select: { user: { select: { id: true, name: true, email: true } } } });
  const allMembers = await prisma.agencyMember.findMany({ where: { agencyId }, select: { user: { select: { id: true, name: true, email: true } } } });
  const people = {};
  for (const m of allMembers) if (m.user) people[m.user.id] = { name: m.user.name, email: m.user.email };
  const ids = [...new Set([...clients.map((c) => c.id), ...members.map((m) => m.user?.id).filter(Boolean)])];
  const empty = summarizeReviewStats({ days, now, page });
  if (!ids.length) return empty;

  const { from } = periodOf(days, now);
  const drafts = await prisma.draft.findMany({
    where: {
      userId: { in: ids },
      OR: [
        { reviewRequestedAt: { gte: from } },
        { status: "à valider" },
        { reviewState: "approved", reviewedAt: { gte: from } },
      ],
    },
    select: { id: true, userId: true, target: true, status: true, text: true, reviewState: true, reviewRequestedAt: true, reviewedAt: true, reviewFlow: true },
    take: 20000,
  });
  const postIds = drafts.map((d) => d.id);
  const events = [];
  for (let i = 0; i < postIds.length; i += 1000) {
    const rows = await prisma.auditEvent.findMany({ where: { agencyId, kind: { in: REVIEW_KINDS }, targetType: "post", targetId: { in: postIds.slice(i, i + 1000) } }, select: { kind: true, actorId: true, actorEmail: true, targetId: true, createdAt: true, meta: true } });
    events.push(...rows.map((r) => ({ kind: r.kind, actorId: r.actorId, actorEmail: r.actorEmail, targetId: r.targetId, at: r.createdAt, reason: r.meta?.reason ?? null })));
  }
  const rule = await reviewRuleOfAgency(agencyId).catch(() => null);
  // Noms des étapes : celles du circuit par défaut et des circuits propres aux pages et voix
  const stepNames = {};
  for (const s of [...(rule?.workflow?.steps ?? []), ...Object.values(rule?.circuits ?? {}).flatMap((c) => c.steps ?? [])]) stepNames[s.id] ??= s.name;
  return summarizeReviewStats({ drafts, events, people, workflow: rule?.workflow ?? null, stepNames, days, now, page });
}
