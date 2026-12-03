import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { cleanEntry, isMonth } from "@/lib/competitors";

async function owned(id, userId) {
  return prisma.competitor.findFirst({ where: { id, userId }, select: { id: true } });
}

// PUT { month, followers?, posts?, reactions?, comments?, note? } : enregistre (ou remplace) la saisie d'un mois
export async function PUT(req, { params }) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { id } = await params;
  if (!(await owned(id, userId))) return NextResponse.json({ error: "Concurrent introuvable." }, { status: 404 });
  const data = cleanEntry(await req.json().catch(() => ({})));
  if (data.error) return NextResponse.json({ error: data.error }, { status: 400 });
  const entry = await prisma.competitorEntry.upsert({ where: { competitorId_month: { competitorId: id, month: data.month } }, create: { competitorId: id, ...data }, update: data });
  return NextResponse.json({ entry });
}

// DELETE ?month=AAAA-MM : efface la saisie d'un mois
export async function DELETE(req, { params }) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { id } = await params;
  const month = new URL(req.url).searchParams.get("month");
  if (!isMonth(month)) return NextResponse.json({ error: "Mois invalide." }, { status: 400 });
  if (!(await owned(id, userId))) return NextResponse.json({ error: "Concurrent introuvable." }, { status: 404 });
  await prisma.competitorEntry.deleteMany({ where: { competitorId: id, month } });
  return NextResponse.json({ ok: true });
}
