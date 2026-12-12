import { prisma } from "../db";
import { compareMonths, bestSlots, byPillar, headlines } from "./insights";
import { summarizeNetworks, networkHeadlines } from "./networks";

// Rapport mensuel de performance d'un client (page entreprise) — agrège des données déjà
// collectées (Draft, PostPerformance, EditorialRecommendation) pour un mois donné.
// Ne calcule ni ne prédit rien de nouveau : un instantané lisible, pensé pour être montré
// tel quel à un client d'agence.

// Instantané le plus complet disponible (J+7 si capturé, sinon le plus tardif)
const pickPerf = (list) => list.find((x) => x.offsetHours === 168) ?? [...list].sort((a, b) => b.offsetHours - a.offsetHours)[0] ?? null;
const engagementsOf = (perf) => (perf.likes ?? 0) + (perf.comments ?? 0) + (perf.shares ?? 0);

// Totaux d'une période (posts publiés, impressions, engagements, taux moyen) : base de la comparaison avec le mois précédent
async function monthTotals(userId, from, to) {
  const rows = await prisma.draft.findMany({
    where: { userId, status: "publié", publishedAt: { gte: from, lt: to } },
    select: { performance: true },
  });
  let impressions = 0, engagements = 0;
  for (const r of rows) { const perf = pickPerf(r.performance); if (perf?.impressions != null) { impressions += perf.impressions; engagements += engagementsOf(perf); } }
  return { postsPublished: rows.length, totalImpressions: impressions, totalEngagements: engagements, avgEngagementRate: impressions ? engagements / impressions : null };
}

export async function getMonthlyReport(userId, { year, month }) {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);

  const posts = await prisma.draft.findMany({
    where: { userId, status: "publié", publishedAt: { gte: start, lt: end } },
    orderBy: { publishedAt: "asc" },
    include: { performance: true, pillar: { select: { name: true } } },
  });

  // Instantané le plus complet disponible pour chaque post (J+7 si capturé, sinon J+1).
  const withRate = posts.map((p) => {
    const perf =
      p.performance.find((x) => x.offsetHours === 168) ??
      [...p.performance].sort((a, b) => b.offsetHours - a.offsetHours)[0] ??
      null;
    const engagements = perf ? (perf.likes ?? 0) + (perf.comments ?? 0) + (perf.shares ?? 0) : null;
    const engagementRate = perf?.impressions ? engagements / perf.impressions : null;
    return {
      id: p.id,
      theme: p.theme,
      excerpt: p.text.slice(0, 140),
      publishedAt: p.publishedAt,
      impressions: perf?.impressions ?? null,
      engagements,
      engagementRate,
      pillar: p.pillar?.name ?? null,
    };
  });

  const withStats = withRate.filter((p) => p.impressions != null);
  const totalImpressions = withStats.reduce((s, p) => s + p.impressions, 0);
  const totalEngagements = withStats.reduce((s, p) => s + (p.engagements ?? 0), 0);
  const avgEngagementRate = totalImpressions ? totalEngagements / totalImpressions : null;

  const topPosts = [...withStats].sort((a, b) => (b.engagementRate ?? 0) - (a.engagementRate ?? 0)).slice(0, 3);

  const recoCounts = await prisma.editorialRecommendation.groupBy({
    by: ["status"],
    where: { userId, createdAt: { gte: start, lt: end } },
    _count: true,
  });
  const recommendations = Object.fromEntries(recoCounts.map((r) => [r.status, r._count]));
  const proposed = Object.values(recommendations).reduce((s, n) => s + n, 0);
  const followed = (recommendations["générée"] ?? 0) + (recommendations["planifiée"] ?? 0);

  // Validation par le client final (lien de validation) : posts qu'il a validés ce mois-ci
  const clientApproved = await prisma.draft.count({ where: { userId, clientApprovedAt: { gte: start, lt: end } } });

  // Lecture comparée : mois précédent, meilleurs créneaux (sur les 90 jours qui précèdent la fin du mois, pour un échantillon plus solide) et piliers
  const prevStart = new Date(year, month - 2, 1);
  const prev = await monthTotals(userId, prevStart, start);
  const cmp = compareMonths({ postsPublished: posts.length, totalImpressions, totalEngagements, avgEngagementRate }, prev);
  const windowStart = new Date(end.getTime() - 90 * 86400000);
  const windowPosts = await prisma.draft.findMany({
    where: { userId, status: "publié", publishedAt: { gte: windowStart, lt: end } },
    select: { publishedAt: true, performance: true },
  });
  const slots = bestSlots(windowPosts.map((p) => { const perf = pickPerf(p.performance); return { publishedAt: p.publishedAt, impressions: perf?.impressions ?? null, engagements: perf ? engagementsOf(perf) : null }; }));
  const pillars = byPillar(withStats.map((p) => ({ pillar: p.pillar, impressions: p.impressions, engagements: p.engagements })));
  const prevName = prevStart.toLocaleDateString("fr-FR", { month: "long" });
  // Autres réseaux (Instagram, Facebook) : posts publiés ce mois-là et le mois précédent, avec leurs mesures
  const netSelect = { network: true, text: true, publishedAt: true, reach: true, impressions: true, likes: true, comments: true, shares: true, saves: true, statsAt: true, draft: { select: { type: true } } };
  const [netRows, netPrev] = await Promise.all([
    prisma.networkPost.findMany({ where: { userId, status: "publié", publishedAt: { gte: start, lt: end } }, select: netSelect }),
    prisma.networkPost.findMany({ where: { userId, status: "publié", publishedAt: { gte: prevStart, lt: start } }, select: netSelect }),
  ]);
  const networks = summarizeNetworks(netRows, netPrev);
  const insights = { comparison: cmp, bestSlots: slots, pillars, headlines: [...headlines(cmp, { monthName: prevName, slots, pillars }), ...networkHeadlines(networks)] };

  return {
    period: { year, month },
    insights,
    networks,
    clientApproved,
    postsPublished: posts.length,
    postsWithStats: withStats.length,
    totalImpressions,
    totalEngagements,
    avgEngagementRate,
    topPosts,
    posts: withRate,
    recommendations: { proposed, followed },
  };
}
