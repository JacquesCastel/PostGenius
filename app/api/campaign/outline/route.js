import { NextResponse } from "next/server";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { checkFeature, limitBody } from "@/lib/gating";
import { userContextBlock, freeSlotsFor } from "@/lib/campaign";
import { userWithContext } from "@/lib/contexts";
import { logUsage } from "@/lib/usage";
import { rateLimit } from "@/lib/ratelimit";

// Plan d'une campagne AVANT la rédaction : pour chaque créneau libre, l'IA propose un titre et un angle ; le client les relit, les modifie,
// puis valide. Rien n'est créé ici (ni campagne, ni post) : ce plan est ensuite transmis à /api/campaign/plan, qui rédige chaque post dans son angle.

export const maxDuration = 60;

export async function POST(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });

  const feat = await checkFeature(userId, "campaigns", "L'outil de campagne");
  if (!feat.ok) return NextResponse.json(limitBody(feat), { status: 403 });
  if (!rateLimit(`campaign-outline:${userId}`, { limit: 20, windowMs: 3600_000 })) {
    return NextResponse.json({ error: "Trop de plans demandés pour l'instant. Réessayez dans une heure." }, { status: 429 });
  }

  const { theme, objective, mood, context, contextId, periodDays } = await req.json();
  if (!theme?.trim()) return NextResponse.json({ error: "Thème requis." }, { status: 400 });

  let user;
  try {
    ({ user } = await userWithContext(userId, contextId || null));
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
  if (!user.publishDays) return NextResponse.json({ error: "Définissez d'abord vos jours de publication." }, { status: 400 });
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "Service d'écriture indisponible." }, { status: 503 });

  const slots = await freeSlotsFor(userId, user, [7, 14, 30].includes(periodDays) ? periodDays : 7);
  if (!slots.length) return NextResponse.json({ error: "Aucun créneau libre sur cette période : élargissez la période ou ajoutez des jours." }, { status: 400 });
  const n = slots.length;

  const prompt = `Un client prépare une campagne de ${n} post${n > 1 ? "s" : ""} LinkedIn, un par date, sur le thème : "${String(theme).slice(0, 300)}"${objective ? ` (objectif : ${String(objective).slice(0, 80)})` : ""}${mood ? `, humeur : ${String(mood).slice(0, 40)}` : ""}.

Ce que l'on sait du client :${userContextBlock(user) || "\n- (rien)"}
${context ? `\nBrief, réponses et exemple validé par le client :\n${String(context).slice(0, 4000)}\n` : ""}
Dates : ${slots.map((s, i) => `n°${i + 1} ${s.toISOString().slice(0, 10)}`).join(", ")}.

Propose le plan : pour chaque post, un TITRE court (70 caractères au plus) et un ANGLE (une phrase de 160 caractères au plus : ce que le post démontre ou raconte).
Règles :
- une progression : le premier post pose le sujet, le dernier conclut et propose une suite ;
- aucun angle répété d'un post à l'autre ;
- ne jamais inventer de chiffre, de nom de client ou de fait qui ne figure pas dans ce qui précède : en cas de doute, formule l'angle sans chiffre ;
- tu écris en français, dans la voix du client, sans jargon.

Réponds UNIQUEMENT en JSON : {"items":[{"title":"...","angle":"..."}]} avec exactement ${n} élément${n > 1 ? "s" : ""}, dans l'ordre des dates.`;

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6", max_tokens: 2000, messages: [{ role: "user", content: prompt }] }),
    });
    if (!res.ok) throw new Error("API Claude (" + res.status + ")");
    const data = await res.json();
    logUsage(userId, { context: "plan-campagne", inputTokens: data.usage?.input_tokens ?? 0, outputTokens: data.usage?.output_tokens ?? 0 });
    const match = (data.content?.[0]?.text ?? "").match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match[0]);
    const raw = Array.isArray(parsed.items) ? parsed.items : [];
    const items = slots.map((s, i) => ({
      at: s.toISOString(),
      title: String(raw[i]?.title ?? "").trim().slice(0, 120),
      angle: String(raw[i]?.angle ?? "").trim().slice(0, 300),
    }));
    return NextResponse.json({ items });
  } catch (e) {
    console.error("Erreur plan de campagne:", e);
    return NextResponse.json({ error: "Impossible de proposer un plan pour l'instant. Réessayez, ou lancez la campagne sans plan." }, { status: 502 });
  }
}
