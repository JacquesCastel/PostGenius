import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { checkAccess } from "@/lib/gating";
import { publishInstagramOnlyDraft, INSTAGRAM_TARGET } from "@/lib/instagramOnly";

// POST : publie maintenant un post « Instagram seulement » (version adaptée relue, ou adaptée automatiquement)
export const maxDuration = 60;

export async function POST(req, { params }) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const access = await checkAccess(userId);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: 403 });
  const { id } = await params;
  const draft = await prisma.draft.findFirst({ where: { id, userId } });
  if (!draft) return NextResponse.json({ error: "Post introuvable." }, { status: 404 });
  if (draft.target !== INSTAGRAM_TARGET) return NextResponse.json({ error: "Ce post n'est pas destiné à Instagram seul." }, { status: 400 });
  const r = await publishInstagramOnlyDraft(draft);
  return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: 502 });
}
