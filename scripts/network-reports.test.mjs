import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { insightValue, parseInstagramStats, parseFacebookStats, needsCapture } from "../lib/networkStatsParse.js";
import { summarizeNetworks, networkHeadlines } from "../lib/reports/networks.js";
const s = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("lecture tolérante des réponses de Meta", () => {
  const ig = parseInstagramStats({ like_count: 40, comments_count: 5 }, { data: [{ name: "reach", values: [{ value: 900 }] }, { name: "views", total_value: { value: 1300 } }, { name: "saved", values: [{ value: 7 }] }, { name: "shares", values: [{ value: 3 }] }] });
  assert.deepEqual(ig, { reach: 900, impressions: 1300, likes: 40, comments: 5, shares: 3, saves: 7 });
  assert.deepEqual(parseInstagramStats(null, null), { reach: null, impressions: null, likes: null, comments: null, shares: null, saves: null });
  const fb = parseFacebookStats({ reactions: { summary: { total_count: 12 } }, comments: { summary: { total_count: 2 } }, shares: { count: 1 } }, { data: [{ name: "post_impressions_unique", values: [{ value: 500 }] }] });
  assert.equal(fb.reach, 500); assert.equal(fb.likes, 12); assert.equal(fb.shares, 1);
  assert.equal(insightValue({ data: [] }, "reach"), null);
});

test("relevé des mesures : jamais avant publication, toutes les 12 h puis une dernière fois après 8 jours", () => {
  const now = new Date("2026-12-20T12:00:00Z");
  const base = { status: "publié", externalId: "1", publishedAt: new Date("2026-12-19T12:00:00Z"), statsAt: null };
  assert.equal(needsCapture(base, now), true);
  assert.equal(needsCapture({ ...base, statsAt: new Date("2026-12-20T05:00:00Z") }, now), false);
  assert.equal(needsCapture({ ...base, statsAt: new Date("2026-12-19T23:00:00Z") }, now), true);
  const old = { ...base, publishedAt: new Date("2026-12-05T12:00:00Z") };
  assert.equal(needsCapture({ ...old, statsAt: new Date("2026-12-12T00:00:00Z") }, now), true);
  assert.equal(needsCapture({ ...old, statsAt: new Date("2026-12-14T00:00:00Z") }, now), false);
  assert.equal(needsCapture({ ...base, status: "erreur" }, now), false);
});

test("synthèse par réseau : totaux, évolution, meilleur post, phrases", () => {
  const row = (network, o) => ({ network, text: "Un post", publishedAt: new Date(), reach: null, impressions: null, likes: 0, comments: 0, shares: 0, saves: 0, statsAt: new Date(), ...o });
  const rows = [row("instagram", { reach: 1000, likes: 80, comments: 10, saves: 10 }), row("instagram", { reach: 500, likes: 20 }), row("facebook", { reach: 300, likes: 6 })];
  const prev = [row("instagram", { reach: 1000, likes: 50 })];
  const n = summarizeNetworks(rows, prev);
  assert.equal(n.length, 2);
  const ig = n[0];
  assert.deepEqual([ig.posts, ig.reach, ig.engagements], [2, 1500, 120]);
  assert.equal(ig.reachChange, 0.5); assert.equal(ig.engagementsChange, 1.4);
  assert.equal(ig.top.engagements, 100);
  assert.equal(n[1].reachChange, null);
  const h = networkHeadlines(n).join(" ");
  assert.match(h, /Instagram : 2 posts, 1\s500 personnes touchées \(\+50 %\)/);
  assert.match(h, /Instagram est le réseau qui génère le plus d'interactions par post/);
  assert.match(networkHeadlines(summarizeNetworks([row("facebook", { statsAt: null })]))[0], /mesures à venir/);
  assert.deepEqual(summarizeNetworks([], []), []);
});

test("le rapport, l'écran et le planificateur les utilisent", () => {
  assert.match(s("lib/reports/monthly.js"), /summarizeNetworks\(netRows, netPrev\)/);
  assert.match(s("lib/reports/monthly.js"), /networks,\n/);
  assert.match(s("components/MonthlyReportBody.js"), /report-networks/);
  assert.match(s("lib/scheduler.js"), /captureNetworkStats\(\)/);
  assert.match(s("lib/personalMonthlyReport.js"), /report\.networks\?\.length\) continue/);
});
