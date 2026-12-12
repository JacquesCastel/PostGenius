import { logUsage } from "./usage";
import { stripAiDashes } from "./humanText";
import { adaptPrompt, reelCaptionPrompt, NETWORKS } from "./networks";

// Adapte le texte d'un post LinkedIn à un autre réseau (Instagram, Facebook) avec l'IA. Rien n'est enregistré ici.
// Lève une erreur au message lisible si l'IA n'est pas disponible.
export async function adaptTextForNetwork(userId, network, text) {
  if (!NETWORKS[network]) throw new Error("Réseau inconnu.");
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("Clé IA manquante.");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6",
      max_tokens: 1500,
      system: "Tu adaptes des posts de réseaux sociaux en français, dans la voix de leur auteur, sans rien inventer.",
      messages: [{ role: "user", content: adaptPrompt(network, text) }],
    }),
  });
  if (!res.ok) throw new Error("L'IA n'a pas pu adapter le texte. Réessayez.");
  const data = await res.json();
  logUsage(userId, { context: `post : version ${NETWORKS[network].label}`, inputTokens: data.usage?.input_tokens ?? 0, outputTokens: data.usage?.output_tokens ?? 0 });
  const out = stripAiDashes(String(data.content?.[0]?.text ?? "").trim()).slice(0, NETWORKS[network].maxChars);
  if (!out) throw new Error("Réponse vide. Réessayez.");
  return out;
}

// Légende d'un réel Instagram à partir de la description de l'auteur. Rien n'est enregistré ici.
export async function captionForReel(userId, brief) {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("Clé IA manquante.");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6",
      max_tokens: 1000,
      system: "Tu écris des légendes de réels Instagram en français, dans la voix de leur auteur, sans rien inventer.",
      messages: [{ role: "user", content: reelCaptionPrompt(brief) }],
    }),
  });
  if (!res.ok) throw new Error("L'IA n'a pas pu écrire la légende. Réessayez.");
  const data = await res.json();
  logUsage(userId, { context: "légende de réel Instagram", inputTokens: data.usage?.input_tokens ?? 0, outputTokens: data.usage?.output_tokens ?? 0 });
  const out = stripAiDashes(String(data.content?.[0]?.text ?? "").trim()).slice(0, NETWORKS.instagram.maxChars);
  if (!out) throw new Error("Réponse vide. Réessayez.");
  return out;
}
