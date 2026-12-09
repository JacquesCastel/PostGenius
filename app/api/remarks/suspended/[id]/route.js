import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";

// Supprime définitivement une remarque suspendue (elle ne reviendra pas si le réglage change).
export async function DELETE(req, { params }) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { id } = await params;
  const { count } = await prisma.postRemarkSuspended.deleteMany({ where: { id, userId } });
  if (!count) return NextResponse.json({ error: "Remarque introuvable." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
