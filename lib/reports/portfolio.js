// Vue « tous mes clients » d'une agence : ce qui demande de l'attention, et dans quel ordre regarder. PUR (aucun accès base).
// Constats seulement : aucun score opaque, chaque signal dit ce qu'il a observé.

const DAY = 86400000;

// Signaux d'attention d'un client. gravité : 2 = à traiter vite, 1 = à surveiller
// cur / prev : indicateurs du mois et du mois précédent ({ postsPublished, totalImpressions, avgEngagementRate })
export function attentionFlags({ cur, prev, lastPublishedAt = null, scheduled = 0, awaitingClient = 0, changeRequests = 0, now = new Date(), silenceDays = 14, dropThreshold = 0.25 } = {}) {
  const flags = [];
  const since = lastPublishedAt ? Math.floor((now.getTime() - new Date(lastPublishedAt).getTime()) / DAY) : null;
  const everPublished = lastPublishedAt != null;
  // Rien de publié depuis longtemps et rien de programmé : le client « s'éteint »
  if (everPublished && since >= silenceDays && scheduled === 0) flags.push({ id: "silence", level: 2, label: `Aucune publication depuis ${since} jours, rien de programmé` });
  if (!everPublished && prev && prev.postsPublished === 0 && cur.postsPublished === 0 && scheduled === 0) flags.push({ id: "vide", level: 1, label: "Aucun post publié ni programmé" });
  if (changeRequests > 0) flags.push({ id: "modifications", level: 2, label: `${changeRequests} modification${changeRequests > 1 ? "s" : ""} demandée${changeRequests > 1 ? "s" : ""} par le client` });
  if (awaitingClient > 0) flags.push({ id: "attente", level: 1, label: `${awaitingClient} post${awaitingClient > 1 ? "s" : ""} en attente de validation` });
  const base = prev?.totalImpressions ?? 0;
  // Pas de « baisse » quand le mois est vide : le signal « silence » le dit déjà
  if (base >= 500 && cur.totalImpressions != null && cur.postsPublished > 0) {
    const ch = (cur.totalImpressions - base) / base;
    if (ch <= -dropThreshold) flags.push({ id: "baisse", level: 1, label: `Impressions ${Math.round(ch * 100)} % face au mois précédent` });
  }
  return flags;
}

// Tri : d'abord les clients qui ont un signal grave, puis le nombre de signaux, puis l'ordre alphabétique
export function sortByAttention(rows) {
  const score = (r) => (r.flags ?? []).reduce((s, f) => s + (f.level === 2 ? 10 : 1), 0);
  return [...rows].sort((a, b) => score(b) - score(a) || String(a.name).localeCompare(String(b.name), "fr"));
}

// Synthèse en tête de page : combien de clients à traiter, combien tout va bien
export function portfolioSummary(rows) {
  const total = rows.length;
  const urgent = rows.filter((r) => (r.flags ?? []).some((f) => f.level === 2)).length;
  const watch = rows.filter((r) => (r.flags ?? []).length > 0 && !(r.flags ?? []).some((f) => f.level === 2)).length;
  return { total, urgent, watch, ok: total - urgent - watch, published: rows.reduce((s, r) => s + (r.published ?? 0), 0), impressions: rows.reduce((s, r) => s + (r.impressions ?? 0), 0) };
}
