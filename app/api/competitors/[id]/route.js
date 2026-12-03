import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { cleanCompetitor } from "@/lib/competitors";

// PATCH { name, url? } : renomme ; DELETE : arrête de suivre (supprime aussi ses saisies)
export async function PATCH(req, { params }) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { id } = await params;
  const data = cleanCompetitor(await req.json().catch(() => ({})));
  if (data.error) return NextResponse.json({ error: data.error }, { status: 400 });
  const r = await prisma.competitor.updateMany({ where: { id, userId }, data });
  return r.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Concurrent introuvable." }, { status: 404 });
}

export async function DELETE(req, { params }) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { id } = await params;
  const r = await prisma.competitor.deleteMany({ where: { id, userId } });
  return r.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Concurrent introuvable." }, { status: 404 });
}
