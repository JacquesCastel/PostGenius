import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency } from "@/lib/agency";
import { recordAudit } from "@/lib/audit";
import { AUDIENCES, isAudience, canManageAudience } from "@/lib/knowledgeAudience";

// Écran « Connaissance » de l'organisation : les sources de toutes les pages et voix, avec qui les a ajoutées et qui a le droit de les utiliser.
// GET : propriétaire et administrateurs. PATCH { id, audience } : même droit ; la source doit appartenir à une page ou à un membre de l'organisation.
export const dynamic = "force-dynamic";

async function accounts(agencyId) {
  const [pages, members] = await Promise.all([
    prisma.user.findMany({ where: { agencyId }, select: { id: true, name: true, companyName: true, email: true } }),
    prisma.agencyMember.findMany({ where: { agencyId }, select: { userId: true, user: { select: { name: true, email: true } } } }),
  ]);
  const map = new Map();
  for (const u of pages) map.set(u.id, { kind: "page", label: u.companyName || u.name || u.email });
  for (const m of members) map.set(m.userId, { kind: "voice", label: m.user.name || m.user.email });
  return map;
}

export async function GET(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!canManageAudience(auth.role)) return NextResponse.json({ error: "Réservé au propriétaire et aux administrateurs." }, { status: 403 });
  const acc = await accounts(auth.agencyId);
  const rows = await prisma.knowledgeSource.findMany({
    where: { userId: { in: [...acc.keys()] } },
    select: { id: true, userId: true, kind: true, title: true, origin: true, shared: true, audience: true, addedById: true, charCount: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  const people = await prisma.user.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.addedById).filter(Boolean))] } }, select: { id: true, name: true, email: true } });
  const who = new Map(people.map((p) => [p.id, p.name || p.email]));
  return NextResponse.json({
    audiences: AUDIENCES,
    accounts: [...acc.entries()].map(([id, a]) => ({ id, ...a })),
    sources: rows.map((r) => ({
      id: r.id, account: r.userId, kind: r.kind, title: r.title, origin: r.origin, shared: r.shared, audience: r.audience,
      addedBy: r.addedById ? who.get(r.addedById) ?? "Personne retirée" : null, chars: r.charCount, createdAt: r.createdAt,
    })),
  });
}

export async function PATCH(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!canManageAudience(auth.role)) return NextResponse.json({ error: "Réservé au propriétaire et aux administrateurs." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  if (!isAudience(body.audience)) return NextResponse.json({ error: "Niveau inconnu." }, { status: 400 });
  const acc = await accounts(auth.agencyId);
  const src = await prisma.knowledgeSource.findFirst({ where: { id: String(body.id ?? ""), userId: { in: [...acc.keys()] } }, select: { id: true, title: true, audience: true, userId: true } });
  if (!src) return NextResponse.json({ error: "Source introuvable." }, { status: 404 });
  if (src.audience !== body.audience) {
    await prisma.knowledgeSource.update({ where: { id: src.id }, data: { audience: body.audience } });
    void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "knowledge_audience_changed", targetType: "source", targetId: src.id, meta: { title: src.title.slice(0, 80), account: src.userId, from: src.audience, to: body.audience } });
  }
  return NextResponse.json({ ok: true, audience: body.audience });
}
