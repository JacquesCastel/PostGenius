import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency, clientScope } from "@/lib/agency";
import { checkFeature, limitBody } from "@/lib/gating";
import { loadPortfolioRows } from "@/lib/reports/portfolioData";
import { sortByAttention, portfolioSummary } from "@/lib/reports/portfolio";

// GET /api/agency/followup?year=&month= — suivi du mois, une ligne par client (publiés, validés par le client, en attente, programmés)
export async function GET(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const gate = await checkFeature(auth.userId, "orgStats", "Le suivi par client");
  if (!gate.ok) return NextResponse.json(limitBody(gate), { status: 403 });

  const now = new Date();
  const sp = new URL(req.url).searchParams;
  const year = Number(sp.get("year")) || now.getFullYear();
  const month = Number(sp.get("month")) || now.getMonth() + 1;
  if (month < 1 || month > 12) return NextResponse.json({ error: "Mois invalide." }, { status: 400 });

  const clients = await prisma.user.findMany({ where: clientScope(auth), select: { id: true, name: true, companyName: true }, orderBy: { createdAt: "asc" } });
  const rows = await loadPortfolioRows(clients, { year, month, now });
  const sorted = sortByAttention(rows);
  return NextResponse.json({ year, month, rows: sorted, summary: portfolioSummary(sorted) });
}
