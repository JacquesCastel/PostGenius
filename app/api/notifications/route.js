import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";

// GET : la boîte de réception de l'utilisateur (les plus récentes d'abord) et le nombre de non lues
export async function GET(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const [items, unread] = await Promise.all([
    prisma.userNotification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 30, select: { id: true, kind: true, title: true, body: true, view: true, postUrl: true, commentUrn: true, createdAt: true, readAt: true } }),
    prisma.userNotification.count({ where: { userId, readAt: null } }),
  ]);
  return NextResponse.json({ items, unread });
}

// POST { id } marque une notification lue ; { all: true } les marque toutes lues
export async function POST(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (!body.all && !body.id) return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  const { count } = await prisma.userNotification.updateMany({ where: { userId, readAt: null, ...(body.all ? {} : { id: String(body.id) }) }, data: { readAt: new Date() } });
  return NextResponse.json({ ok: true, count });
}
