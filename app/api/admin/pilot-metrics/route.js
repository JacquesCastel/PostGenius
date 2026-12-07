import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { computePilotMetrics } from "@/lib/pilotMetrics";

// Indicateurs de la phase pilote (administrateurs, lecture seule) : activation, délai avant première valeur, campagnes, validations,
// fréquence, rétention J7/J14, coût IA par participant. Pseudonymisé : ni e-mail ni nom ; le pseudonyme est un condensat salé de
// l'identifiant (PILOT_PSEUDO_SALT, sinon AUTH_SECRET), stable d'un appel à l'autre, non réversible sans le sel.
// ?since=AAAA-MM-JJ limite aux comptes créés depuis cette date.
export const dynamic = "force-dynamic";

export async function GET(req) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  const since = new URL(req.url).searchParams.get("since");
  const invites = await prisma.invitation.findMany({ where: { acceptedUserId: { not: null }, ...(since && /^\d{4}-\d{2}-\d{2}$/.test(since) ? { acceptedAt: { gte: new Date(since) } } : {}) }, select: { acceptedUserId: true } });
  const ids = invites.map((i) => i.acceptedUserId);
  const users = await prisma.user.findMany({ where: { id: { in: ids }, role: { not: "admin" } }, select: { id: true, createdAt: true, emailVerifiedAt: true, emailVerificationRequired: true } });
  const uid = users.map((u) => u.id);
  const [drafts, campaigns, activeEvents, ai] = await Promise.all([
    prisma.draft.findMany({ where: { userId: { in: uid } }, select: { userId: true, createdAt: true, status: true, publishedAt: true } }),
    prisma.campaign.findMany({ where: { userId: { in: uid } }, select: { userId: true } }),
    prisma.activityEvent.findMany({ where: { userId: { in: uid }, kind: "active" }, select: { userId: true, createdAt: true } }),
    prisma.aiCall.groupBy({ by: ["userId"], where: { userId: { in: uid }, blocked: false }, _sum: { costMicroUsd: true } }),
  ]);
  const usdPerEur = Number(process.env.AI_USD_PER_EUR) || 1.1;
  const aiCostEur = new Map(ai.map((r) => [r.userId, (r._sum.costMicroUsd ?? 0) / 1e6 / usdPerEur]));
  const salt = process.env.PILOT_PSEUDO_SALT || process.env.AUTH_SECRET || "";
  const pseudo = (id) => crypto.createHash("sha256").update(`${salt}:${id}`).digest("hex").slice(0, 10);
  return NextResponse.json(computePilotMetrics({ users, drafts, campaigns, activeEvents, aiCostEur, pseudo }), { headers: { "Cache-Control": "no-store" } });
}
