// Résumé lisible du profil de rédaction (carte « Ma voix, partout » de la page profil). PUR.
// Il décrit ce que le code applique (réglages) et le vocabulaire retenu ; jamais le texte brut du style déduit.
const WARMTH = ["Institutionnel", "Posé", "Équilibré", "Direct", "Incarné"];
const VOICE = { je: "Je", nous: "Nous", tierce: "Troisième personne" };
const ADDRESS = { tu: "tutoiement", vous: "vouvoiement" };
const EMOJI = { none: "Aucun", symbols: "Symboles seulement", moderate: "Quelques emojis" };
const CLOSING = { reflectiveQuestion: "Question ouverte", conclusiveStatement: "Affirmation nette", resourcePointer: "Renvoi vers une ressource" };

// wp : profil de rédaction enregistré (ou null). → { hasProfile, rows: [{ k, v }], vocabulary: [termes] }
export function voiceSummary(wp) {
  if (!wp || typeof wp !== "object") return { hasProfile: false, rows: [], vocabulary: [] };
  const warmth = Number.isInteger(wp.tone?.warmth) ? wp.tone.warmth : 2;
  const voice = wp.persona?.voice ?? "je";
  const h = wp.hashtags ?? {};
  const hashtags = h.mode === "none" || h.max === 0 ? "Aucun" : h.mode === "closedList" ? `Liste fermée (${(h.list ?? []).length})` : `Libres, ${h.max ?? 3} au plus`;
  return {
    hasProfile: true,
    rows: [
      { k: "Température", v: WARMTH[warmth] ?? WARMTH[2] },
      { k: "Qui parle", v: [VOICE[voice] ?? "Je", ADDRESS[wp.persona?.address]].filter(Boolean).join(", ") },
      { k: "Emojis", v: EMOJI[wp.emoji?.policy ?? "none"] ?? "Aucun" },
      { k: "Hashtags", v: hashtags },
      { k: "Chute", v: CLOSING[wp.closing?.style ?? "reflectiveQuestion"] ?? "Question ouverte" },
    ],
    vocabulary: (Array.isArray(wp.vocabulary) ? wp.vocabulary : []).map((x) => x.term).filter(Boolean),
  };
}
