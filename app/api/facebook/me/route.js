import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";

// Renvoie la page Facebook connectée (ou null).
export async function GET(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ account: null });
  const account = await prisma.facebookAccount.findUnique({ where: { userId }, select: { pageId: true, pageName: true, pagePicture: true } });
  return NextResponse.json({ account: account ?? null });
}
