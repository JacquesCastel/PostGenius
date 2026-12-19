// Le coach d'une organisation (maquette 12) : « Ce qui marche chez vous », sur l'ensemble des pages, sur une page ou sur une voix.
// Même calcul que le coach personnel (lib/coach.js) : comparaisons à la médiane, nombre de posts et niveau de confiance. Pur, testé avec node seul.
// Un post est comparé à la médiane des posts de SA destination (page ou profil) : les audiences d'une page et d'un profil ne se mélangent pas.
import { analyze, MIN_MEASURED, DAY_NAMES } from "./coach.js";
import { bestMeasure, summarize, WINDOWS } from "./measures.js";

export const VOICE_MIN = 30; // la vue par voix n'apparaît qu'à partir de ce nombre de posts mesurés pour cette voix
export const ORG_URN_PREFIX = "urn:li:organization:";

// scope : "pages" (toutes les pages de l'organisation), l'URN d'une page, ou "person:ID" (une voix)
export const scopeKind = (scope) => (!scope || scope === "pages" ? "pages" : String(scope).startsWith("person:") ? "voice" : "page");

export function postMatchesScope(d, scope) {
  const kind = scopeKind(scope);
  if (kind === "pages") return String(d.target ?? "").startsWith(ORG_URN_PREFIX);
  if (kind === "page") return d.target === scope;
  return (d.target ?? "person") === "person" && d.userId === String(scope).slice("person:".length);
}

// drafts : posts publiés { id, userId, target, publishedAt, text, type, imageUrl, videoUrl, youtubeUrl, mood, contextId, performance: [mesures] }
export function coachOfDrafts(drafts, { scope = "pages", now = Date.now() } = {}) {
  const kind = scopeKind(scope);
  const list = drafts.filter((d) => postMatchesScope(d, scope));
  const summary = summarize(list.map((d) => ({ id: d.id, publishedAt: d.publishedAt, measures: d.performance })), now, MIN_MEASURED);
  const rows = [];
  for (const d of list) {
    const m = bestMeasure(d.performance, d.publishedAt, summary.maturity);
    if (!m) continue;
    const { performance, ...rest } = d;
    rows.push({ ...rest, impressions: m.impressions, likes: m.likes, comments: m.comments, shares: m.shares });
  }
  const base = { scope: kind === "pages" ? "pages" : scope, kind, minMeasured: MIN_MEASURED, voiceMin: VOICE_MIN, maturity: WINDOWS[summary.maturity].label };
  // Vue par voix : en dessous du seuil, on ne tire aucun conseil d'un si petit échantillon
  if (kind === "voice" && rows.length < VOICE_MIN) return { ...base, measured: rows.length, needed: Math.max(0, MIN_MEASURED - rows.length), insights: [], slots: null, voiceTooFew: true, voiceNeeded: VOICE_MIN - rows.length };
  const result = analyze(rows);
  const days = result.slots?.days ?? [];
  return {
    ...base, ...result, voiceTooFew: false,
    slotsText: result.slots ? `${days.map((d) => DAY_NAMES[d]).join(" et ")}${result.slots.time ? `, vers ${result.slots.time.replace(":", " h ").replace(/ h 00$/, " h")}` : ""}` : null,
  };
}
