import { NextResponse } from "next/server";
import { stripAiDashes } from "@/lib/humanText";
import { applyUserWritingRules } from "@/lib/writingRulesServer";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { logUsage } from "@/lib/usage";
import { scorePost } from "@/lib/score";
import { checkFeature, limitBody } from "@/lib/gating";
import { getRemarks, remarksPromptBlock } from "@/lib/remarks";
import { authorBlockFor } from "@/lib/datalakeBlock";
import { ANTI_INVENTION_INSTRUCTION } from "@/lib/linkedinRules";
import { cleanFeedback, feedbackBlock, FEEDBACK_OUTPUT_RULE, parseFeedbackOutput } from "@/lib/rewriteFeedback";

// Réécrit un post en appliquant les améliorations d'engagement détectées.
export const maxDuration = 60;

export async function POST(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  if (!process.env.ANTHROPIC_API_KEY)
    return NextResponse.json({ error: "Clé IA manquante." }, { status: 500 });

  const gate = await checkFeature(userId, "scoring", "L'optimisation du post");
  if (!gate.ok) return NextResponse.json(limitBody(gate), { status: 403 });

  const { text, type, scope = "all", tips, feedback: rawFeedback } = await req.json();
  // Commentaire reçu ou consigne libre à intégrer : remplace les pistes d'engagement pour cette réécriture
  const feedback = cleanFeedback(rawFeedback);
  if (rawFeedback && !feedback) return NextResponse.json({ error: "Collez un commentaire ou écrivez une consigne." }, { status: 400 });
  if (!text?.trim()) return NextResponse.json({ error: "Texte requis." }, { status: 400 });

  // Liste des améliorations à appliquer : critères de forme non réussis (heuristique)
  // + conseils de fond affichés à l'utilisateur (panneau "Conseils personnalisés (IA)"),
  // pour que "Réécrire avec ces conseils" applique bien tout ce qui est visible à l'écran.
  const heur = scorePost({ text, type });
  const improvements = heur.factors.filter((f) => !f.ok).map((f) => `- ${f.label} : ${f.advice}`);
  const tipLines = (Array.isArray(tips) ? tips : [])
    .filter((t) => typeof t === "string" && t.trim())
    .slice(0, 3)
    .map((t) => `- À ajouter ou renforcer : ${t.trim().slice(0, 300)}`);
  improvements.push(...tipLines);
  if (feedback) improvements.length = 0;

  // Périmètre de la réécriture
  const SCOPE = {
    all: "Réécris l'INTÉGRALITÉ du post.",
    hook: "Réécris UNIQUEMENT l'accroche (la toute première ligne). Conserve EXACTEMENT le reste du post tel quel. Renvoie le post complet.",
    body: "Réécris UNIQUEMENT le corps du post (tout sauf la première ligne d'accroche et la conclusion / appel à l'action final). Conserve l'accroche et la conclusion à l'identique. Renvoie le post complet.",
    signature: "Réécris ou ajoute UNIQUEMENT la conclusion : l'appel à l'action final et la signature. Conserve l'accroche et le corps à l'identique. Renvoie le post complet.",
  };
  const scopeInstruction = SCOPE[scope] || SCOPE.all;

  // Style de l'auteur pour rester fidèle
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { tone: true, styleNotes: true },
  });

  const remarks = await getRemarks(userId);
  // Datalake de l'auteur (sources, éléments de langage, exemples de voix) pour que la réécriture reste dans sa voix et ses faits
  const authorBlock = await authorBlockFor(userId, String(text).slice(0, 600));

  const prompt = `Voici un post LinkedIn :
"""
${text}
"""

PÉRIMÈTRE : ${scopeInstruction}

${feedback ? `${feedbackBlock(feedback)}\nAjuste le post en conséquence (uniquement sur la partie concernée par le périmètre ci-dessus).` : `Améliore la forme du post (accroche, aération, incitation à échanger), en appliquant ces pistes (uniquement sur la partie concernée par le périmètre ci-dessus) :\n${improvements.length ? improvements.join("\n") : "- Renforce l'accroche, l'aération et l'incitation à commenter."}`}

Règles :${!feedback && (scope === "hook" || scope === "all") ? "\n- La première ligne (accroche) doit faire MOINS de 90 caractères et porter à elle seule l'idée du post : elle seule s'affiche avant le « voir plus ». Une tension (question ou promesse) peut l'aider à percuter, mais seulement si ça sert le sens — pas une formule obligatoire." : ""}
- Garde le même sujet, le même message et la MÊME LANGUE que le post d'origine (ne traduis jamais).
- Respecte le ton ${user?.tone ? `"${user.tone}"` : "de l'auteur"}.${user?.styleNotes ? `\n- Consignes de style à respecter : ${user.styleNotes}.` : ""}${remarksPromptBlock(remarks)}${authorBlock}
- ${ANTI_INVENTION_INSTRUCTION}
- ${feedback ? FEEDBACK_OUTPUT_RULE : "Réponds UNIQUEMENT avec le texte du post complet réécrit (aucun commentaire autour)."}`;

  let data;
  try {
    const aiRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6",
        max_tokens: 1200,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    data = await aiRes.json();
    if (!aiRes.ok) throw new Error("api");
  } catch {
    return NextResponse.json({ error: "La réécriture a échoué. Réessayez." }, { status: 502 });
  }

  const parsed = feedback ? parseFeedbackOutput(data?.content?.[0]?.text) : { text: (data?.content?.[0]?.text || "").trim(), note: null };
  const out = await applyUserWritingRules(userId, stripAiDashes(parsed.text));
  if (!out) return NextResponse.json({ error: "Réécriture vide." }, { status: 502 });

  logUsage(userId, {
    kind: "claude",
    context: "score-rewrite",
    inputTokens: data?.usage?.input_tokens ?? 0,
    outputTokens: data?.usage?.output_tokens ?? 0,
  });

  return NextResponse.json({ text: out, ...(feedback ? { note: parsed.note } : {}) });
}
