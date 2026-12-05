import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { budgetSnapshot } from "@/lib/aiLedger";
import { categoryOf, pricingConfig, dayKey, monthKey } from "@/lib/aiPricing";

// Tableau de suivi des consommations et coûts IA (administrateurs). Source : registre AiCall, sans aucun contenu ni donnée personnelle.
// Coûts en euros, d'après les tarifs configurés (lib/aiPricing.js) : ce sont des ESTIMATIONS à recaler sur la facturation des fournisseurs.
// ?days=30 (période, 1 à 90) ; ?format=csv : coûts par fonctionnalité en CSV.
export const dynamic = "force-dynamic";

const eur = (micro) => Math.round((Number(micro) / 1e6 / pricingConfig().usdPerEur) * 10000) / 10000;

export async function GET(req) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  const url = new URL(req.url);
  const days = Math.min(90, Math.max(1, Number(url.searchParams.get("days")) || 30));
  const since = dayKey(new Date(Date.now() - days * 86400000));
  const month = monthKey();

  const [byFeature, byModel, byDay, byAgency, bySpace, status, perSpaceStats, firstWeek] = await Promise.all([
    prisma.$queryRaw`SELECT feature, COUNT(*)::int AS calls, SUM("costMicroUsd")::bigint AS cost, SUM("inputTokens")::bigint AS tin, SUM("outputTokens")::bigint AS tout,
        COUNT(*) FILTER (WHERE status = 0 OR status >= 429)::int AS failed FROM "AiCall" WHERE day >= ${since} AND NOT blocked GROUP BY feature ORDER BY cost DESC NULLS LAST`,
    prisma.$queryRaw`SELECT provider, COALESCE(model, '(sans modèle)') AS model, operation, COUNT(*)::int AS calls, SUM("costMicroUsd")::bigint AS cost,
        SUM("inputTokens")::bigint AS tin, SUM("outputTokens")::bigint AS tout, SUM(units)::float AS units FROM "AiCall" WHERE day >= ${since} AND NOT blocked
        GROUP BY provider, model, operation ORDER BY cost DESC NULLS LAST`,
    prisma.$queryRaw`SELECT day, COUNT(*)::int AS calls, SUM("costMicroUsd")::bigint AS cost FROM "AiCall" WHERE day >= ${since} AND NOT blocked GROUP BY day ORDER BY day`,
    prisma.$queryRaw`SELECT "agencyId" AS agency, COUNT(*)::int AS calls, SUM("costMicroUsd")::bigint AS cost FROM "AiCall" WHERE day LIKE ${month + "%"} AND "agencyId" IS NOT NULL AND NOT blocked
        GROUP BY "agencyId" ORDER BY cost DESC LIMIT 25`,
    prisma.$queryRaw`SELECT "userId" AS space, COUNT(*)::int AS calls, SUM("costMicroUsd")::bigint AS cost FROM "AiCall" WHERE day LIKE ${month + "%"} AND "userId" IS NOT NULL AND NOT blocked
        GROUP BY "userId" ORDER BY cost DESC LIMIT 15`,
    prisma.$queryRaw`SELECT COUNT(*) FILTER (WHERE blocked)::int AS blocked, COUNT(*) FILTER (WHERE estimated)::int AS estimated, COUNT(*)::int AS total FROM "AiCall" WHERE day >= ${since}`,
    prisma.$queryRaw`SELECT COUNT(*)::int AS spaces, percentile_cont(0.5) WITHIN GROUP (ORDER BY c)::float AS median, percentile_cont(0.9) WITHIN GROUP (ORDER BY c)::float AS p90, MAX(c)::float AS max
        FROM (SELECT SUM("costMicroUsd") AS c FROM "AiCall" WHERE day LIKE ${month + "%"} AND "userId" IS NOT NULL AND NOT blocked GROUP BY "userId") t`,
    // Coût complet des 7 premiers jours d'un espace créé dans la période : approximation du « coût d'un parcours d'activation »
    prisma.$queryRaw`SELECT COUNT(*)::int AS spaces, percentile_cont(0.5) WITHIN GROUP (ORDER BY c)::float AS median, percentile_cont(0.9) WITHIN GROUP (ORDER BY c)::float AS p90
        FROM (SELECT SUM(a."costMicroUsd") AS c FROM "AiCall" a JOIN "User" u ON u.id = a."userId" WHERE u."createdAt" >= NOW() - (${days} || ' days')::interval
              AND a."at" <= u."createdAt" + interval '7 days' AND NOT a.blocked GROUP BY a."userId") t`,
  ]);

  const cats = {};
  for (const r of byFeature) { const c = categoryOf(r.feature); cats[c] ??= { calls: 0, cost: 0 }; cats[c].calls += r.calls; cats[c].cost += Number(r.cost ?? 0); }
  const stats = (r) => ({ spaces: r?.spaces ?? 0, medianEur: eur(r?.median ?? 0), p90Eur: eur(r?.p90 ?? 0), maxEur: eur(r?.max ?? 0) });

  if (url.searchParams.get("format") === "csv") {
    const lines = ["fonctionnalite;rubrique;appels;echecs;jetons_entree;jetons_sortie;cout_eur"];
    for (const r of byFeature) lines.push([r.feature, categoryOf(r.feature), r.calls, r.failed, r.tin ?? 0, r.tout ?? 0, eur(r.cost ?? 0)].join(";"));
    return new NextResponse(lines.join("\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="couts-ia-${dayKey()}.csv"` } });
  }

  return NextResponse.json({
    periodDays: days,
    note: "Coûts estimés d'après les tarifs configurés (hypothèses, à recaler sur la facturation des fournisseurs). Aucun contenu ni donnée personnelle dans ce registre : les « espaces » sont des identifiants internes.",
    budget: budgetSnapshot(),
    totals: { ...status[0], costEur: eur(byDay.reduce((s, r) => s + Number(r.cost ?? 0), 0)) },
    byDay: byDay.map((r) => ({ day: r.day, calls: r.calls, costEur: eur(r.cost ?? 0) })),
    byCategory: Object.entries(cats).map(([category, v]) => ({ category, calls: v.calls, costEur: eur(v.cost) })).sort((a, b) => b.costEur - a.costEur),
    byFeature: byFeature.map((r) => ({ feature: r.feature, category: categoryOf(r.feature), calls: r.calls, failedCalls: r.failed, inputTokens: Number(r.tin ?? 0), outputTokens: Number(r.tout ?? 0), costEur: eur(r.cost ?? 0) })),
    byModel: byModel.map((r) => ({ provider: r.provider, model: r.model, operation: r.operation, calls: r.calls, inputTokens: Number(r.tin ?? 0), outputTokens: Number(r.tout ?? 0), units: r.units ?? 0, costEur: eur(r.cost ?? 0) })),
    thisMonth: {
      month,
      perSpace: stats(perSpaceStats[0]), // espaces consommateurs : médiane, 90e centile, maximum
      byAgency: byAgency.map((r) => ({ agency: r.agency, calls: r.calls, costEur: eur(r.cost ?? 0) })),
      topSpaces: bySpace.map((r) => ({ space: r.space, calls: r.calls, costEur: eur(r.cost ?? 0) })),
    },
    activationCostFirst7Days: stats(firstWeek[0]),
    retriesNote: "Les nouvelles tentatives ne sont pas distinguées d'un premier appel côté garde ; « failedCalls » (échec réseau, 429 ou 5xx) en est l'indicateur indirect : chaque appel, réussi ou non, est compté et consomme du budget.",
  });
}
