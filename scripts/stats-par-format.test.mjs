// Statistiques Instagram par format dans le rapport mensuel (réels, carrousels, stories, posts).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { summarizeNetworks, networkHeadlines, formatOf } from "../lib/reports/networks.js";

const at = new Date("2026-12-05T10:00:00Z");
const row = (type, reach, likes, comments = 0) => ({ network: "instagram", text: "t", publishedAt: at, reach, impressions: reach, likes, comments, shares: 0, saves: 0, statsAt: at, draft: { type } });

test("format d'un post d'après son brouillon", () => {
  assert.equal(formatOf({ draft: { type: "reel" } }), "reel");
  assert.equal(formatOf({ draft: { type: "story" } }), "story");
  assert.equal(formatOf({ draft: { type: "carrousel" } }), "carousel");
  assert.equal(formatOf({ draft: { type: "simple" } }), "post");
  assert.equal(formatOf({}), "post");
});

test("tableau par format seulement s'il y a au moins deux formats", () => {
  const only = summarizeNetworks([row("simple", 100, 10), row("simple", 200, 20)]);
  assert.equal(only[0].formats, undefined);
  const mixed = summarizeNetworks([row("simple", 100, 10), row("reel", 500, 80), row("reel", 700, 120), row("simple", 150, 12)]);
  const f = mixed[0].formats;
  assert.deepEqual(f.map((x) => x.format), ["post", "reel"]);
  assert.equal(f.find((x) => x.format === "reel").reach, 1200);
  assert.equal(f.find((x) => x.format === "reel").engagements, 200);
  assert.equal(f.find((x) => x.format === "post").posts, 2);
});

test("phrase du format le plus efficace : stories exclues, au moins 2 posts mesurés par format", () => {
  const rows = [row("simple", 100, 10), row("simple", 120, 12), row("reel", 500, 80), row("reel", 700, 120), row("story", 90, 0, 400), row("story", 80, 0, 500)];
  const heads = networkHeadlines(summarizeNetworks(rows));
  assert.ok(heads.some((h) => /réels : 100 interactions par post/.test(h)), heads.join(" | "));
  // un format avec un seul post mesuré ne sert pas de comparaison
  const few = networkHeadlines(summarizeNetworks([row("simple", 100, 10), row("simple", 100, 10), row("reel", 500, 80)]));
  assert.ok(!few.some((h) => /le format qui fonctionne/.test(h)));
});

test("rapport : le type du brouillon est lu et le tableau est affiché", () => {
  assert.match(fs.readFileSync(new URL("../lib/reports/monthly.js", import.meta.url), "utf8"), /draft: \{ select: \{ type: true \} \}/);
  assert.match(fs.readFileSync(new URL("../components/MonthlyReportBody.js", import.meta.url), "utf8"), /report-formats-\$\{n\.network\}/);
});
