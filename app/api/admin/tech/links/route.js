import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { summarizeCampaigns } from "@/lib/campaignStats";

// Liens suivis (utm_source / utm_campaign) : visites des 30 derniers jours et inscriptions qui en découlent.
// Mesure sans cookie : les visites et les inscriptions ne sont pas reliées entre elles, seulement rapprochées par le nom du lien.
export async function GET(req) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  const now = Date.now();
  const since = new Date(now - 30 * 86400000);
  const sinceDay = since.toISOString().slice(0, 10);
  const [visits, users, first] = await Promise.all([
    prisma.siteVisit.findMany({
      where: { day: { gte: sinceDay }, utmSource: { not: null } },
      select: { day: true, path: true, visitor: true, utmSource: true, utmCampaign: true },
    }),
    prisma.user.findMany({
      where: { role: { not: "admin" }, agencyId: null, createdAt: { gte: since } },
      select: { signupSource: true, signupCampaign: true, subscriptionStatus: true },
    }),
    prisma.siteVisit.findFirst({ where: { utmSource: { not: null } }, orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
  ]);
  const { rows, signupsWithoutOrigin } = summarizeCampaigns(visits, users);
  return NextResponse.json({ rows: rows.slice(0, 50), signupsWithoutOrigin, since: first?.createdAt ?? null });
}
