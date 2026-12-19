// Tableau de bord de l'organisation : calculs purs, sans base de données (testés dans scripts/org-dashboard.test.mjs).
// Ce sont les POSTS qui comptent, pas leurs auteurs : une ligne par page LinkedIn, et une ligne par « voix personnelle » (le profil d'un compte).

import { evaluate } from "./reviewWorkflowCore.js";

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
export function summarizeDashboard({ drafts = [], accounts = {}, pages = {}, perf = {}, days, now = new Date(), page = null, range = null } = {}) {
  // `range` { from, to } : période libre (bilan d'un mois civil) ; sinon les `days` derniers jours
  const period = range ? { days: Math.round((range.to - range.from) / DAY), from: range.from, to: range.to } : periodOf(days, now);
  const weeks = new Map(weeksOf(period.from, period.to).map((w) => [w, { published: 0, impressions: 0 }]));
  const res = () => ({ measured: 0, impressions: 0, reactions: 0 });
  const results = res();
  const delays = { all: [] }; // heures entre la demande de validation et la validation, par groupe
  const stages = { drafted: 0, inReview: 0, validated: 0, published: 0 };
  const group = (d) => {
    const key = groupKey(d);
    let g = groups.get(key);
    if (!g) { g = { key, kind: isPageTarget(d.target) ? "page" : "voix", accountId: isPageTarget(d.target) ? null : d.userId, label: null, published: 0, pending: 0, error: 0, ...res() }; groups.set(key, g); }
    return g;
  };
  const groups = new Map();
  const totals = { published: 0, pending: 0, error: 0 };

  for (const d of drafts) {
    const key = groupKey(d);
    if (page && key !== page) continue;
    // Étapes du circuit (état à ce jour) : rédigés, en validation, validés (programmés avec validation), puis publiés plus bas
    if (d.status === "brouillon") stages.drafted++;
    else if (d.status === "à valider") stages.inReview++;
    else if (d.status === "programmé" && d.reviewState === "approved") stages.validated++;
    // Délai de validation : posts validés dans la période, dont on connaît la date de demande (les anciens posts n'en ont pas)
    const h = validationHours(d, period);
    if (h != null) { (delays[key] ??= []).push(h); delays.all.push(h); group(d); }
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
    const g = group(d);
    g[kind]++;
    if (m) { for (const t of [g, results]) { t.measured++; t.impressions += m.impressions; t.reactions += m.reactions; } }
  }
  stages.published = totals.published;

  const rows = [...groups.values()].map((g) => {
    Object.assign(g, confidenceOf(g), { delay: delayOf(delays[g.key]) });
    const label = g.kind === "page" ? (pages[g.key] || "Page LinkedIn") : `${accounts[g.accountId]?.name || accounts[g.accountId]?.email || "Compte"} · voix personnelle`;
    return { ...g, label };
  }).sort((a, b) => b.published - a.published || a.label.localeCompare(b.label));

  return { period: { days: period.days, from: period.from.toISOString(), to: period.to.toISOString() }, totals, results: { ...results, ...confidenceOf(results) }, delay: delayOf(delays.all), stages, weeks: [...weeks].map(([week, v]) => ({ week, published: v.published, impressions: v.impressions })), rows };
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

// Heures entre la demande de validation et la validation complète. Nul si le post n'a pas de date de demande (posts d'avant le suivi),
// n'est pas validé, a été validé hors période, ou si les dates sont incohérentes (jamais un délai négatif).
export function validationHours(d, period) {
  if (d?.reviewState !== "approved" || !d.reviewRequestedAt || !d.reviewedAt) return null;
  const req = new Date(d.reviewRequestedAt);
  const done = new Date(d.reviewedAt);
  if (Number.isNaN(req.getTime()) || Number.isNaN(done.getTime()) || done < req) return null;
  if (period && !(done >= period.from && done < period.to)) return null;
  return (done - req) / 3600000;
}

const medianOf = (a) => {
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// Délai moyen et médian (en heures, arrondis à 0,1) avec le nombre de posts : sans donnée, `avgHours` vaut null (« non disponible »).
// `enough` à partir de MIN_MEASURED posts, comme pour les résultats.
export function delayOf(hours) {
  const list = hours ?? [];
  const n = list.length;
  const r = (v) => Math.round(v * 10) / 10;
  return {
    n,
    avgHours: n ? r(list.reduce((s, x) => s + x, 0) / n) : null,
    medianHours: n ? r(medianOf(list)) : null,
    enough: n >= MIN_MEASURED,
    needed: Math.max(0, MIN_MEASURED - n),
  };
}

// Posts actuellement « à valider », par étape du circuit (l'étape qui les retient). Sans circuit : une seule étape « Validation ».
// `waiting` = posts en attente depuis plus d'un jour. Renvoie la liste triée, l'étape qui retient le plus de posts en premier (le goulot).
export function stepCounts(inReview, workflow, now = new Date()) {
  const by = new Map();
  for (const d of inReview ?? []) {
    const name = workflow?.steps?.length ? (evaluate(workflow, d).current?.step?.name ?? "Dernière étape validée") : "Validation";
    const e = by.get(name) ?? { name, count: 0, waiting: 0 };
    e.count++;
    if (d.reviewRequestedAt && now - new Date(d.reviewRequestedAt) > 86400000) e.waiting++;
    by.set(name, e);
  }
  return [...by.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
