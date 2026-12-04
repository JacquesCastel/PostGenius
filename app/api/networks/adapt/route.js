import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { checkAccess } from "@/lib/gating";
import { logUsage } from "@/lib/usage";
import { stripAiDashes } from "@/lib/humanText";
import { adaptPrompt, NETWORKS } from "@/lib/networks";

// POST { draftId, network } : propose le texte du post adapté à Instagram ou Facebook (rien n'est enregistré ici).
export const maxDuration = 60;

export async function POST(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "Clé IA manquante." }, { status: 500 });
  const access = await checkAccess(userId);
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: 403 });
  const { draftId, network } = await req.json().catch(() => ({}));
  if (!NETWORKS[network]) return NextResponse.json({ error: "Réseau inconnu." }, { status: 400 });
  const draft = await prisma.draft.findFirst({ where: { id: String(draftId ?? ""), userId }, select: { text: true } });
  if (!draft?.text?.trim()) return NextResponse.json({ error: "Post introuvable ou vide." }, { status: 404 });

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6",
      max_tokens: 1500,
      system: "Tu adaptes des posts de réseaux sociaux en français, dans la voix de leur auteur, sans rien inventer.",
      messages: [{ role: "user", content: adaptPrompt(network, draft.text) }],
    }),
  });
  if (!res.ok) return NextResponse.json({ error: "L'IA n'a pas pu adapter le texte. Réessayez." }, { status: 502 });
  const data = await res.json();
  logUsage(userId, { context: `post : version ${NETWORKS[network].label}`, inputTokens: data.usage?.input_tokens ?? 0, outputTokens: data.usage?.output_tokens ?? 0 });
  const text = stripAiDashes(String(data.content?.[0]?.text ?? "").trim()).slice(0, NETWORKS[network].maxChars);
  if (!text) return NextResponse.json({ error: "Réponse vide. Réessayez." }, { status: 502 });
  return NextResponse.json({ text });
}
