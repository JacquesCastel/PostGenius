import { prisma } from "./db";
import { applyRulesToText } from "./generationRules.js";

// Garanties APRÈS génération pour les rédacteurs qui ne passent pas par /api/generate (campagnes, événements, séries de réutilisation,
// réécriture du score) : émojis, tirets, hashtags, graphies et typographie du profil de rédaction de la personne.
// Jamais bloquant : sans profil, ou en cas d'erreur, le texte du modèle est renvoyé tel quel.
export async function applyUserWritingRules(userId, text) {
  try {
    if (!userId || typeof text !== "string" || !text) return text;
    const u = await prisma.user.findUnique({ where: { id: userId }, select: { writingProfile: true } });
    if (!u?.writingProfile) return text;
    return applyRulesToText(text, u.writingProfile).text;
  } catch (e) {
    console.error("Règles de rédaction non appliquées:", e);
    return text;
  }
}
