import { prisma } from "../db";
import { getMonthlyReport } from "./monthly";
import { attentionFlags } from "./portfolio";

// Une ligne par client d'une agence pour un mois : indicateurs, évolution face au mois précédent et signaux d'attention.
// Partagé par l'écran « Suivi et rapports » (/api/agency/followup) et par l'e-mail mensuel de l'agence.
// clients : [{ id, name, companyName }]
export async function loadPortfolioRows(clients, { year, month, now = new Date() }) {
  const rows = [];
  for (const c of clients) {
    const [r, awaitingClient, changeRequests, scheduled, last] = await Promise.all([
      getMonthlyReport(c.id, { year, month }),
      prisma.draft.count({ where: { userId: c.id, status: "à valider", clientFeedback: null } }),
      prisma.draft.count({ where: { userId: c.id, status: "à valider", clientFeedback: { not: null } } }),
      prisma.draft.count({ where: { userId: c.id, status: "programmé" } }),
      prisma.draft.findFirst({ where: { userId: c.id, status: "publié", publishedAt: { not: null } }, orderBy: { publishedAt: "desc" }, select: { publishedAt: true } }),
    ]);
    const cmp = r.insights.comparison;
    const flags = attentionFlags({
      cur: { postsPublished: r.postsPublished, totalImpressions: r.totalImpressions, avgEngagementRate: r.avgEngagementRate },
      prev: { postsPublished: cmp.postsPublished.previous, totalImpressions: cmp.totalImpressions.previous, avgEngagementRate: cmp.avgEngagementRate.previous },
      lastPublishedAt: last?.publishedAt ?? null, scheduled, awaitingClient, changeRequests, now,
    });
    rows.push({
      id: c.id, name: c.companyName || c.name,
      published: r.postsPublished, impressions: r.totalImpressions, engagementRate: r.avgEngagementRate,
      clientApproved: r.clientApproved, awaitingClient, changeRequests, scheduled,
      impressionsChange: cmp.totalImpressions.change, engagementDiffPoints: cmp.avgEngagementRate.diffPoints, publishedPrevious: cmp.postsPublished.previous,
      lastPublishedAt: last?.publishedAt ?? null, flags,
    });
  }
  return rows;
}
