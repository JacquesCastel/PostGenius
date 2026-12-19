// Tableau de bord de l'organisation : calculs purs, sans base de données (testés dans scripts/org-dashboard.test.mjs).
// Ce sont les POSTS qui comptent, pas leurs auteurs : une ligne par page LinkedIn, et une ligne par « voix personnelle » (le profil d'un compte).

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
 * Publiés : statut « publié » dont la date de publication tombe dans la période. En attente de validation et en erreur : état actuel
 * (un post en attente l'est aujourd'hui, quelle que soit la période).
 * `page` (facultatif) : ne garde que cette page, ou cette voix (« person:ID »).
 */
export function summarizeDashboard({ drafts = [], accounts = {}, pages = {}, days, now = new Date(), page = null } = {}) {
  const period = periodOf(days, now);
  const weeks = new Map(weeksOf(period.from, period.to).map((w) => [w, 0]));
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
    if (kind === "published") {
      const w = weekStart(d.publishedAt);
      if (weeks.has(w)) weeks.set(w, weeks.get(w) + 1);
    }
    const g = groups.get(key) ?? { key, kind: isPageTarget(d.target) ? "page" : "voix", accountId: isPageTarget(d.target) ? null : d.userId, label: null, published: 0, pending: 0, error: 0 };
    g[kind]++;
    groups.set(key, g);
  }

  const rows = [...groups.values()].map((g) => {
    const label = g.kind === "page" ? (pages[g.key] || "Page LinkedIn") : `${accounts[g.accountId]?.name || accounts[g.accountId]?.email || "Compte"} · voix personnelle`;
    return { ...g, label };
  }).sort((a, b) => b.published - a.published || a.label.localeCompare(b.label));

  return { period: { days: period.days, from: period.from.toISOString(), to: period.to.toISOString() }, totals, weeks: [...weeks].map(([week, published]) => ({ week, published })), rows };
}
