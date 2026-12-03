import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { getMonthlyReport } from "@/lib/reports/monthly";
import { benchmark, cleanCompetitor, currentMonth, isMonth, MAX_COMPETITORS, MONTHS_SHOWN } from "@/lib/competitors";

// GET /api/competitors?month=AAAA-MM : concurrents suivis, leurs saisies, et la comparaison avec vos chiffres du mois
export async function GET(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const q = new URL(req.url).searchParams.get("month");
  const month = isMonth(q) ? q : currentMonth();
  const [year, m] = month.split("-").map(Number);
  const [competitors, report] = await Promise.all([
    prisma.competitor.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, include: { entries: { orderBy: { month: "desc" }, take: MONTHS_SHOWN } } }),
    getMonthlyReport(userId, { year, month: m }),
  ]);
  const own = { posts: report.postsPublished, engagements: report.postsWithStats ? report.totalEngagements : null };
  return NextResponse.json({ month, competitors, own, comparison: benchmark(own, competitors, month) });
}

// POST { name, url? } : ajoute un concurrent à suivre
export async function POST(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const data = cleanCompetitor(await req.json().catch(() => ({})));
  if (data.error) return NextResponse.json({ error: data.error }, { status: 400 });
  if ((await prisma.competitor.count({ where: { userId } })) >= MAX_COMPETITORS) return NextResponse.json({ error: `Vous suivez déjà ${MAX_COMPETITORS} concurrents : retirez-en un avant d'en ajouter.` }, { status: 400 });
  const competitor = await prisma.competitor.create({ data: { userId, ...data } });
  return NextResponse.json({ competitor });
}
