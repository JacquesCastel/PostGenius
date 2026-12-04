import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { cleanNetworkPost, NETWORK_IDS } from "@/lib/networks";

async function owned(id, userId) {
  return prisma.draft.findFirst({ where: { id, userId }, select: { id: true, status: true, imageUrl: true } });
}

// GET : les versions du post sur les autres réseaux, et les comptes connectés
export async function GET(req, { params }) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { id } = await params;
  const draft = await owned(id, userId);
  if (!draft) return NextResponse.json({ error: "Post introuvable." }, { status: 404 });
  const [posts, ig, fb] = await Promise.all([
    prisma.networkPost.findMany({ where: { draftId: id }, select: { network: true, text: true, status: true, error: true, externalId: true, publishedAt: true } }),
    prisma.instagramAccount.findUnique({ where: { userId }, select: { igUsername: true } }),
    prisma.facebookAccount.findUnique({ where: { userId }, select: { pageName: true } }),
  ]);
  return NextResponse.json({
    posts, hasImage: !!draft.imageUrl, published: draft.status === "publié",
    accounts: { instagram: ig ? { name: ig.igUsername ? `@${ig.igUsername}` : "Instagram" } : null, facebook: fb ? { name: fb.pageName || "Page Facebook" } : null },
  });
}

// PUT { network, text } : prévoit (ou met à jour) la version pour ce réseau ; elle part avec la publication LinkedIn
export async function PUT(req, { params }) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { id } = await params;
  const draft = await owned(id, userId);
  if (!draft) return NextResponse.json({ error: "Post introuvable." }, { status: 404 });
  const data = cleanNetworkPost(await req.json().catch(() => ({})));
  if (data.error) return NextResponse.json({ error: data.error }, { status: 400 });
  const connected = data.network === "instagram" ? await prisma.instagramAccount.findUnique({ where: { userId }, select: { id: true } }) : await prisma.facebookAccount.findUnique({ where: { userId }, select: { id: true } });
  if (!connected) return NextResponse.json({ error: "Connectez d'abord ce réseau." }, { status: 400 });
  if (data.network === "instagram" && !draft.imageUrl) return NextResponse.json({ error: "Instagram exige une image : ajoutez une image au post." }, { status: 400 });
  const np = await prisma.networkPost.upsert({
    where: { draftId_network: { draftId: id, network: data.network } },
    create: { draftId: id, userId, ...data, status: "programmé" },
    update: { text: data.text, ...(draft.status === "publié" ? {} : { status: "programmé", error: null }) },
  });
  return NextResponse.json({ post: { network: np.network, status: np.status } });
}

// DELETE ?network= : ne plus publier sur ce réseau
export async function DELETE(req, { params }) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { id } = await params;
  const network = new URL(req.url).searchParams.get("network");
  if (!NETWORK_IDS.includes(network)) return NextResponse.json({ error: "Réseau inconnu." }, { status: 400 });
  if (!(await owned(id, userId))) return NextResponse.json({ error: "Post introuvable." }, { status: 404 });
  await prisma.networkPost.deleteMany({ where: { draftId: id, userId, network, status: { not: "publié" } } });
  return NextResponse.json({ ok: true });
}
