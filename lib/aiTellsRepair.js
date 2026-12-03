// Passe de correction du style, côté serveur : appel IA distinct de la génération (la génération elle-même reste à un seul appel).
// Ne s'exécute que si un tic est détecté ; `systemPromptFor` est fourni par la route de génération (langue du post).
import { stripAiDashes } from "./humanText";
import { detectAiTells, repairPrompt } from "./aiTells";
import { logUsage } from "./usage";

// Passe de correction : si le texte contient encore des tics d'IA (négation puis affirmation, séries de trois, calques, émoji au milieu d'une phrase),
// il est repris UNE fois, passage par passage. Le texte d'origine est conservé si la reprise échoue ou n'améliore rien.
export async function repairAiTells({ text, apiKey, userId, language, systemPromptFor }) {
  const before = detectAiTells(stripAiDashes(text));
  if (!before.length) return text;
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6",
        max_tokens: 2048,
        system: systemPromptFor("Tu es un relecteur éditorial. Tu corriges uniquement les tournures signalées, sans changer le sens.", language),
        messages: [{ role: "user", content: repairPrompt(text, before) }],
      }),
    });
    if (!res.ok) return text;
    const data = await res.json();
    logUsage(userId, { context: "post : relecture du style", inputTokens: data.usage?.input_tokens ?? 0, outputTokens: data.usage?.output_tokens ?? 0 });
    const m = (data.content?.[0]?.text ?? "").match(/\{[\s\S]*\}/);
    const fixed = m ? JSON.parse(m[0]).text : null;
    if (typeof fixed !== "string" || fixed.trim().length < text.trim().length * 0.6) return text;
    return detectAiTells(stripAiDashes(fixed)).length < before.length ? fixed : text;
  } catch {
    return text;
  }
}
