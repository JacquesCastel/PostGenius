// Lecture tolérante des réponses de Meta et règle de relevé des mesures (fonctions pures, voir lib/networkStats.js).
const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== undefined && v !== "" ? Math.round(Number(v)) : null);

// Valeur d'une mesure dans une réponse « insights » (data: [{ name, values: [{ value }] }] ou total_value)
export function insightValue(data, name) {
  const m = (data?.data ?? []).find((x) => x?.name === name);
  if (!m) return null;
  return num(m.total_value?.value ?? m.values?.[0]?.value);
}

// format : "post" | "reel" | "story". Une story n'a ni j'aime ni commentaires publics : ses « réponses » comptent comme commentaires.
export function parseInstagramStats(media, insights, format = "post") {
  return {
    reach: insightValue(insights, "reach"),
    impressions: insightValue(insights, "views") ?? insightValue(insights, "impressions"),
    likes: num(media?.like_count),
    comments: format === "story" ? insightValue(insights, "replies") : num(media?.comments_count),
    shares: insightValue(insights, "shares"),
    saves: insightValue(insights, "saved"),
  };
}

export function parseFacebookStats(post, insights) {
  return {
    reach: insightValue(insights, "post_impressions_unique") ?? insightValue(insights, "post_media_view"),
    impressions: insightValue(insights, "post_impressions") ?? insightValue(insights, "post_media_view"),
    likes: num(post?.reactions?.summary?.total_count),
    comments: num(post?.comments?.summary?.total_count),
    shares: num(post?.shares?.count) ?? 0,
    saves: null,
  };
}

// Faut-il relire les mesures de ce post ? Toutes les 12 h pendant ses 8 premiers jours, puis une dernière fois une fois ce délai passé.
export function needsCapture(np, now = new Date()) {
  if (np.status !== "publié" || !np.externalId || !np.publishedAt) return false;
  const ageMs = now - new Date(np.publishedAt);
  if (ageMs > 45 * 86400000) return false;
  if (!np.statsAt) return true;
  // Story : elle disparaît au bout de 24 h, ses chiffres se relèvent donc souvent pendant ce temps, puis plus jamais
  if (np.draft?.type === "story") return ageMs <= 24 * 3600000 && now - new Date(np.statsAt) >= 2 * 3600000;
  const since = now - new Date(np.statsAt);
  if (ageMs <= 8 * 86400000) return since >= 12 * 3600000;
  return new Date(np.statsAt) < new Date(new Date(np.publishedAt).getTime() + 8 * 86400000);
}

