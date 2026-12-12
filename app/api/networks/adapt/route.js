import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { checkAccess } from "@/lib/gating";
import { NETWORKS, REEL_BRIEF_MIN } from "@/lib/networks";
import { adaptTextForNetwork, captionForReel } from "@/lib/networkAdapt";

// POST { draftId, network } : propose le texte du post adapté à Instagram ou Facebook (rien n'est enregistré ici).
export const maxDuration = 60;

export async function POST(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "Clé IA manquante." }, { status: 500 });
  const access = await checkAccess(userId);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: 403 });
  const { draftId, network, text, format, brief } = await req.json().catch(() => ({}));
  // Légende d'un réel : écrite à partir de la description de l'auteur (la vidéo n'est pas lue)
  if (format === "reel") {
    const b = String(brief ?? "").trim();
    if (b.length < REEL_BRIEF_MIN) return NextResponse.json({ error: "Décrivez votre réel en une ou deux phrases." }, { status: 400 });
    try {
      return NextResponse.json({ text: await captionForReel(userId, b) });
    } catch (e) {
      return NextResponse.json({ error: e.message }, { status: 502 });
    }
  }
  if (!NETWORKS[network]) return NextResponse.json({ error: "Réseau inconnu." }, { status: 400 });
  // Texte donné directement (post tout juste généré, pas encore enregistré) ou texte d'un brouillon
  const draft = draftId ? await prisma.draft.findFirst({ where: { id: String(draftId), userId }, select: { text: true } }) : { text: String(text ?? "").slice(0, 8000) };
  if (!draft?.text?.trim()) return NextResponse.json({ error: "Post introuvable ou vide." }, { status: 404 });

  try {
    return NextResponse.json({ text: await adaptTextForNetwork(userId, network, draft.text) });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 502 });
  }
}
