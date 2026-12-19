import { sessionActorId } from "@/lib/audit";
import { NextResponse } from "next/server";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { createDirectPosts } from "@/lib/directPosts";

// POST { items: [{ channels: [{ channel, text }], imageUrl, scheduledAt, asDraft, validate }] } : programme des posts déjà rédigés (un seul, ou un lot).
export const maxDuration = 60;

export async function POST(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const r = await createDirectPosts(userId, body?.items, { actorId: await sessionActorId(req) });
  if (r.error) return NextResponse.json({ error: r.error, code: r.code, created: r.created }, { status: r.status ?? 400 });
  return NextResponse.json({ created: r.created });
}
