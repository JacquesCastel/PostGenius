// Statistiques du circuit de validation d'une organisation (maquette 11) : où les posts attendent et pourquoi ils reviennent.
// Fonctions pures, testées avec node seul. Des délais et des comptes, jamais une note aux personnes.
import { periodOf, validationHours, delayOf, MIN_MEASURED, groupKey } from "./orgDashboardCore.js";
import { countReasons } from "./reviewReasons.js";

const HOUR = 3600000;
export const BLOCKED_AFTER_HOURS = 48;
export const REVIEW_KINDS = ["post_validated", "post_changes_requested", "post_urgent_validated"];

const median = (a) => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return Math.round((s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) * 10) / 10;
};
const firstLine = (t) => String(t ?? "").split("\n").find((l) => l.trim())?.trim().slice(0, 90) ?? "Post sans texte";

// Plus petit délai de relance des étapes du circuit : « le délai fixé » de la maquette. Nul si aucune étape n'en fixe.
export function lateAfterHours(workflow) {
  const list = (workflow?.steps ?? []).map((s) => s.remindAfterHours).filter((h) => Number.isFinite(h) && h > 0);
  return list.length ? Math.min(...list) : null;
}

// Temps passé sur chaque étape du circuit (maquette 11) : pour un post validé dans la période, une étape commence quand la précédente se termine
// (la première, à la demande de validation) et se termine à sa dernière approbation. Les approbations viennent du circuit lui-même (Draft.reviewFlow).
// Un post validé en urgence n'a pas suivi le circuit : il n'entre pas ici. Étapes dans l'ordre du circuit, puis les autres.
export function stepTimes(rows, stepNames = {}, order = []) {
  const by = new Map();
  for (const { d } of rows) {
    const approvals = Array.isArray(d.reviewFlow?.approvals) ? d.reviewFlow.approvals.filter((a) => a?.step && a?.at) : [];
    if (!approvals.length || !d.reviewRequestedAt) continue;
    // Fin de chaque étape = sa dernière approbation ; les étapes sont prises dans l'ordre où elles se terminent
    const ended = new Map();
    for (const a of approvals) ended.set(a.step, Math.max(ended.get(a.step) ?? 0, new Date(a.at).getTime()));
    let prev = new Date(d.reviewRequestedAt).getTime();
    for (const [step, end] of [...ended.entries()].sort((x, y) => x[1] - y[1])) {
      const h = (end - prev) / HOUR;
      prev = end;
      if (!(h >= 0)) continue;
      (by.get(step) ?? by.set(step, []).get(step)).push(h);
    }
  }
  const rank = (id) => { const i = order.indexOf(id); return i < 0 ? 999 : i; };
  return [...by.entries()]
    .map(([id, hours]) => ({ id, name: stepNames[id] ?? id, n: hours.length, medianHours: median(hours), enough: hours.length >= MIN_MEASURED }))
    .sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name));
}

/**
 * drafts : { id, userId, target, status, text, reviewState, reviewRequestedAt, reviewedAt } (posts passés en validation dans la période,
 *          validés dans la période, ou encore à valider)
 * events : { kind, actorId, actorEmail, targetId, at, reason? } (post_validated / post_changes_requested / post_urgent_validated ; les demandes de modification de tous
 *          les posts validés de la période, pour le « premier coup »)
 * people : { [userId]: { name, email } }
 */
export function summarizeReviewStats({ drafts = [], events = [], people = {}, workflow = null, stepNames = {}, days, now = new Date(), page = null } = {}) {
  const period = periodOf(days, now);
  const inScope = (d) => !page || groupKey(d) === page;
  const scoped = drafts.filter(inScope);
  const ids = new Set(scoped.map((d) => d.id));
  const evs = events.filter((e) => ids.has(e.targetId));
  const inPeriod = (v) => v && new Date(v) >= period.from && new Date(v) < period.to;

  const passed = scoped.filter((d) => inPeriod(d.reviewRequestedAt)).length;
  const validated = scoped.map((d) => ({ d, h: validationHours(d, period) })).filter((x) => x.h != null);
  const delay = delayOf(validated.map((x) => x.h));

  // Validés du premier coup : aucune demande de modification enregistrée sur le post
  // (un post validé en urgence n'a pas suivi le circuit : il n'entre pas dans ce calcul)
  const changed = new Set(evs.filter((e) => e.kind === "post_changes_requested").map((e) => e.targetId));
  const urgentIds = new Set(evs.filter((e) => e.kind === "post_urgent_validated").map((e) => e.targetId));
  const normal = validated.filter((x) => !urgentIds.has(x.d.id));
  const firstTry = normal.filter((x) => !changed.has(x.d.id)).length;
  const first = { n: normal.length, count: firstTry, pct: normal.length ? Math.round((firstTry / normal.length) * 100) : null, enough: normal.length >= MIN_MEASURED, needed: Math.max(0, MIN_MEASURED - normal.length) };

  // En attente à ce jour : en retard sur le délai fixé, bloqués depuis plus de 48 h
  const waiting = scoped.filter((d) => d.status === "à valider" && d.reviewRequestedAt).map((d) => ({ d, hours: (now - new Date(d.reviewRequestedAt)) / HOUR })).filter((x) => x.hours >= 0);
  const lateAfter = lateAfterHours(workflow);
  const late = lateAfter == null ? null : waiting.filter((x) => x.hours > lateAfter).length;
  const blocked = waiting.filter((x) => x.hours > BLOCKED_AFTER_HOURS).sort((a, b) => b.hours - a.hours);

  // Par validateur : ce que la personne a traité dans la période (comptes et délai médian, jamais un classement)
  const periodEvents = evs.filter((x) => inPeriod(x.at));
  const reasons = countReasons(periodEvents);
  const urgent = periodEvents.filter((e) => e.kind === "post_urgent_validated").length;
  const draftOf = new Map(scoped.map((d) => [d.id, d]));
  const by = new Map();
  for (const e of periodEvents.filter((x) => x.kind !== "post_urgent_validated")) {
    const key = e.actorId ?? e.actorEmail ?? "inconnu";
    const row = by.get(key) ?? { key, name: people[e.actorId]?.name || people[e.actorId]?.email || e.actorEmail || "Personne retirée", validated: 0, changes: 0, hours: [] };
    if (e.kind === "post_validated") {
      row.validated++;
      const req = draftOf.get(e.targetId)?.reviewRequestedAt;
      const h = req ? (new Date(e.at) - new Date(req)) / HOUR : null;
      if (h != null && h >= 0) row.hours.push(h);
    } else row.changes++;
    by.set(key, row);
  }
  const validators = [...by.values()].map((r) => ({ key: r.key, name: r.name, treated: r.validated + r.changes, changes: r.changes, medianHours: median(r.hours) })).sort((a, b) => b.treated - a.treated || a.name.localeCompare(b.name));

  return {
    period: { days: period.days },
    passed, delay, firstTry: first,
    late: { count: late, afterHours: lateAfter },
    blocked: { count: blocked.length, afterHours: BLOCKED_AFTER_HOURS, items: blocked.slice(0, 10).map((x) => ({ id: x.d.id, title: firstLine(x.d.text), hours: Math.round(x.hours) })) },
    validators, reasons, urgent,
    steps: stepTimes(normal, stepNames, (workflow?.steps ?? []).map((s) => s.id)),
  };
}
