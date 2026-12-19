import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { publishNetworkPost } from "@/lib/networkPublish";
import { NETWORK_IDS } from "@/lib/networks";
import { publicationBlocked } from "@/lib/internalReview";

// POST { network } : publie maintenant la version prévue pour ce réseau (ou la reprend après une erreur)
export async function POST(req, { params }) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { id } = await params;
  const { network } = await req.json().catch(() => ({}));
  if (!NETWORK_IDS.includes(network)) return NextResponse.json({ error: "Réseau inconnu." }, { status: 400 });
  const draft = await prisma.draft.findFirst({ where: { id, userId }, select: { id: true, userId: true, text: true, imageUrl: true, mentions: true, reviewState: true, reviewedTextHash: true, reviewFlow: true, clientApprovedAt: true } });
  const np = draft && (await prisma.networkPost.findFirst({ where: { draftId: id, userId, network } }));
  if (!np) return NextResponse.json({ error: "Aucune version prévue pour ce réseau." }, { status: 404 });
  const blocked = await publicationBlocked(draft);
  if (blocked) return NextResponse.json({ error: blocked, code: "review_required" }, { status: 403 });
  if (np.status === "publié") return NextResponse.json({ error: "Déjà publié sur ce réseau." }, { status: 409 });
  const r = await publishNetworkPost(np, draft);
  return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: 502 });
}
