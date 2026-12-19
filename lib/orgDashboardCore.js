// Tableau de bord de l'organisation : calculs purs, sans base de données (testés dans scripts/org-dashboard.test.mjs).
// Ce sont les POSTS qui comptent, pas leurs auteurs : une ligne par page LinkedIn, et une ligne par « voix personnelle » (le profil d'un compte).

// Même seuil que le coach (lib/coach.js MIN_MEASURED) : en dessous, on montre les chiffres mais jamais de tendance ni de taux.
export const MIN_MEASURED = 8;
export const PERIODS = [7, 30, 90, 365];
export const DEFAULT_DAYS = 30;
const DAY = 86400000;

// Nombre de jours demandé, ramené à une valeur permise (jamais une période arbitraire)
export function normalizeDays(v) {
  const n = Number(v);
  return PERIODS.includes(n) ? n : DEFAULT_DAYS;
}

// Période [from, to) : les `days` derniers jours jusqu'à maintenant
export function periodOf(days, now = new Date()) {
  const d = normalizeDays(days);
  const to = new Date(now);
  return { days: d, from: new Date(to.getTime() - d * DAY), to };
}

// Lundi (UTC) de la semaine d'une date, en AAAA-MM-JJ
export function weekStart(date) {
  const d = new Date(date);
  const dow = (d.getUTCDay() + 6) % 7; // lundi = 0
  const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dow));
  return m.toISOString().slice(0, 10);
}

// Toutes les semaines de la période, même sans publication (la courbe n'a pas de trou)
export function weeksOf(from, to) {
  const out = [];
  for (let w = new Date(`${weekStart(from)}T00:00:00.000Z`); w < to; w = new Date(w.getTime() + 7 * DAY)) out.push(w.toISOString().slice(0, 10));
  return out;
}

export const isPageTarget = (t) => typeof t === "string" && t.startsWith("urn:li:organization:");

// Clé de regroupement : la page visée, ou la voix personnelle du compte
export const groupKey = (d) => (isPageTarget(d.target) ? d.target : `person:${d.userId}`);

/**
 * drafts   : [{ id, userId, target, status, publishedAt }]
 * accounts : { [userId]: { name, email } }
 * pages    : { [urn]: nom }
 * perf     : { [draftId]: { impressions, likes, comments, shares } } — la mesure la plus récente de chaque post (`pickLatestMeasure`)
 * Un post est « mesuré » s'il est publié dans la période et a des impressions (comme le coach). Réactions = j'aime + commentaires + partages.
 * Publiés : statut « publié » dont la date de publication tombe dans la période. En attente de validation et en erreur : état actuel
 * (un post en attente l'est aujourd'hui, quelle que soit la période).
 * `page` (facultatif) : ne garde que cette page, ou cette voix (« person:ID »).
 */
export function summarizeDashboard({ drafts = [], accounts = {}, pages = {}, perf = {}, days, now = new Date(), page = null } = {}) {
  const period = periodOf(days, now);
  const weeks = new Map(weeksOf(period.from, period.to).map((w) => [w, { published: 0, impressions: 0 }]));
  const res = () => ({ measured: 0, impressions: 0, reactions: 0 });
  const results = res();
  const groups = new Map();
  const totals = { published: 0, pending: 0, error: 0 };

  for (const d of drafts) {
    const key = groupKey(d);
    if (page && key !== page) continue;
    let kind = null;
    if (d.status === "publié") {
      const at = d.publishedAt ? new Date(d.publishedAt) : null;
      if (at && at >= period.from && at < period.to) kind = "published";
    } else if (d.status === "à valider") kind = "pending";
    else if (d.status === "erreur") kind = "error";
    if (!kind) continue;
    totals[kind]++;
    const m = kind === "published" ? measureOf(perf[d.id]) : null;
    if (kind === "published") {
      const w = weekStart(d.publishedAt);
      if (weeks.has(w)) { const e = weeks.get(w); e.published++; if (m) e.impressions += m.impressions; }
    }
    const g = groups.get(key) ?? { key, kind: isPageTarget(d.target) ? "page" : "voix", accountId: isPageTarget(d.target) ? null : d.userId, label: null, published: 0, pending: 0, error: 0, ...res() };
    g[kind]++;
    if (m) { for (const t of [g, results]) { t.measured++; t.impressions += m.impressions; t.reactions += m.reactions; } }
    groups.set(key, g);
  }

  const rows = [...groups.values()].map((g) => {
    Object.assign(g, confidenceOf(g));
    const label = g.kind === "page" ? (pages[g.key] || "Page LinkedIn") : `${accounts[g.accountId]?.name || accounts[g.accountId]?.email || "Compte"} · voix personnelle`;
    return { ...g, label };
  }).sort((a, b) => b.published - a.published || a.label.localeCompare(b.label));

  return { period: { days: period.days, from: period.from.toISOString(), to: period.to.toISOString() }, totals, results: { ...results, ...confidenceOf(results) }, weeks: [...weeks].map(([week, v]) => ({ week, published: v.published, impressions: v.impressions })), rows };
}

// Mesure d'un post : null s'il n'a pas d'impressions (jamais mesuré, ou compte LinkedIn non connecté)
export function measureOf(p) {
  if (!p || !p.impressions || p.impressions <= 0) return null;
  return { impressions: p.impressions, reactions: (p.likes ?? 0) + (p.comments ?? 0) + (p.shares ?? 0) };
}

// Mesure la plus récente de chaque post (J+7 si elle existe, sinon J+1) : [{ draftId, offsetHours, impressions, likes, comments, shares }] → { [draftId]: mesure }
export function pickLatestMeasure(rows) {
  const best = {};
  for (const r of rows ?? []) if (!best[r.draftId] || r.offsetHours > best[r.draftId].offsetHours) best[r.draftId] = r;
  return best;
}

// Niveau de confiance d'un ensemble de posts : `enough` vrai à partir de MIN_MEASURED posts mesurés. En dessous, `needed` dit combien il en manque
// et aucun taux n'est donné (`rate` nul). Sans aucune mesure, `impressions` et `reactions` valent null : « pas de mesure », jamais un zéro trompeur.
export function confidenceOf(g) {
  const enough = g.measured >= MIN_MEASURED;
  const none = g.measured === 0;
  return {
    enough,
    needed: Math.max(0, MIN_MEASURED - g.measured),
    rate: enough && g.impressions > 0 ? g.reactions / g.impressions : null,
    ...(none ? { impressions: null, reactions: null } : {}),
  };
}
