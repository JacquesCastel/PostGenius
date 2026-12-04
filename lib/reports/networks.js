import { change } from "./insights.js";

// Synthèse des autres réseaux (Instagram, Facebook) pour le rapport mensuel. Fonctions pures : les lignes viennent de NetworkPost.
export const NETWORK_LABELS = { instagram: "Instagram", facebook: "Facebook" };
const engagementsOf = (r) => (r.likes ?? 0) + (r.comments ?? 0) + (r.shares ?? 0) + (r.saves ?? 0);
const hasStats = (r) => r.statsAt != null;
const reachOf = (r) => r.reach ?? r.impressions ?? null;

function totals(rows) {
  const measured = rows.filter(hasStats);
  const reach = measured.reduce((s, r) => s + (reachOf(r) ?? 0), 0);
  const engagements = measured.reduce((s, r) => s + engagementsOf(r), 0);
  return { posts: rows.length, withStats: measured.length, reach, engagements, perPost: measured.length ? engagements / measured.length : null, rate: reach ? engagements / reach : null };
}

// rows / previousRows : [{ network, text, publishedAt, reach, impressions, likes, comments, shares, saves, statsAt }]
export function summarizeNetworks(rows, previousRows = []) {
  const out = [];
  for (const network of Object.keys(NETWORK_LABELS)) {
    const mine = rows.filter((r) => r.network === network);
    if (!mine.length) continue;
    const cur = totals(mine);
    const prev = totals(previousRows.filter((r) => r.network === network));
    const top = [...mine].filter(hasStats).sort((a, b) => engagementsOf(b) - engagementsOf(a))[0] ?? null;
    out.push({
      network, label: NETWORK_LABELS[network], ...cur,
      reachChange: prev.posts ? change(cur.reach, prev.reach) : null,
      engagementsChange: prev.posts ? change(cur.engagements, prev.engagements) : null,
      top: top ? { excerpt: String(top.text ?? "").slice(0, 140), engagements: engagementsOf(top), reach: reachOf(top) } : null,
    });
  }
  return out;
}

const fmt = (n) => Math.round(n).toLocaleString("fr-FR");
const pc = (c) => (c == null || Math.abs(c) < 0.005 ? "" : ` (${c > 0 ? "+" : "−"}${Math.round(Math.abs(c) * 100)} %)`);

// Phrases pour « Ce mois-ci en bref »
export function networkHeadlines(networks) {
  const out = [];
  for (const n of networks) {
    if (!n.withStats) { out.push(`${n.label} : ${n.posts} post${n.posts > 1 ? "s" : ""} publié${n.posts > 1 ? "s" : ""}, mesures à venir.`); continue; }
    out.push(`${n.label} : ${n.posts} post${n.posts > 1 ? "s" : ""}, ${fmt(n.reach)} personnes touchées${pc(n.reachChange)} et ${fmt(n.engagements)} interactions${pc(n.engagementsChange)}.`);
  }
  if (networks.length > 1) {
    const best = [...networks].filter((n) => n.perPost != null).sort((a, b) => b.perPost - a.perPost)[0];
    if (best) out.push(`${best.label} est le réseau qui génère le plus d'interactions par post ce mois-ci (${fmt(best.perPost)}).`);
  }
  return out;
}
