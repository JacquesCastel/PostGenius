// Rapport client enrichi : évolution face au mois précédent, meilleurs créneaux, performance par pilier.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { change, compareMonths, bestSlots, byPillar, headlines } from "../lib/reports/insights.js";

const month = (o) => ({ postsPublished: 8, totalImpressions: 12400, totalEngagements: 500, avgEngagementRate: 0.04, ...o });

test("variation : relative, nulle sans base de comparaison", () => {
  assert.equal(change(12400, 10000), 0.24);
  assert.equal(change(5, 0), null);
  assert.equal(change(5, null), null);
});
test("comparaison des mois : points d'engagement et mois précédent vide", () => {
  const c = compareMonths(month(), month({ postsPublished: 6, totalImpressions: 10000, totalEngagements: 350, avgEngagementRate: 0.035 }));
  assert.equal(c.hasPrevious, true);
  assert.equal(c.totalImpressions.change, 0.24);
  assert.ok(Math.abs(c.avgEngagementRate.diffPoints - 0.5) < 1e-9);
  const vide = compareMonths(month(), { postsPublished: 0, totalImpressions: 0, totalEngagements: 0, avgEngagementRate: null });
  assert.equal(vide.hasPrevious, false);
  assert.equal(vide.totalImpressions.change, null);
});
test("phrases de synthèse : chiffrées, sans bruit sous le seuil", () => {
  const c = compareMonths(month(), month({ postsPublished: 6, totalImpressions: 10000, avgEngagementRate: 0.035 }));
  const h = headlines(c, { monthName: "août" });
  assert.ok(h.includes("Impressions +24 % par rapport à août."));
  assert.ok(h.includes("8 posts publiés contre 6 en août."));
  assert.deepEqual(headlines(compareMonths(month(), month({ totalImpressions: 12300, avgEngagementRate: 0.0399 }))).filter((x) => /Impressions|Engagement/.test(x)), []);
  assert.deepEqual(headlines(compareMonths(month(), month({ postsPublished: 0, totalImpressions: 0 }))), []);
});
test("meilleurs créneaux : masqués si l'échantillon est trop petit", () => {
  const few = [...Array(3)].map((_, i) => ({ publishedAt: new Date(Date.UTC(2026, 8, 1 + i, 9)), impressions: 1000, engagements: 50 }));
  assert.deepEqual(bestSlots(few), { sample: 3, day: null, band: null });
});
test("la tranche horaire suit l'heure de Paris, pas celle du serveur", () => {
  // 10 h UTC en septembre = 12 h à Paris (midi) ; 16 h UTC = 18 h (soir)
  const mk = (h, eng, n) => [...Array(n)].map((_, i) => ({ publishedAt: new Date(Date.UTC(2026, 8, 1 + i, h)), impressions: 1000, engagements: eng }));
  const s = bestSlots([...mk(10, 80, 3), ...mk(16, 20, 3)]);
  assert.equal(s.band.label, "à midi (11 h à 14 h)");
  assert.ok(Math.abs(s.band.rate - 0.08) < 1e-9);
});
test("piliers : regroupés, triés, posts sans pilier ou sans mesure ignorés", () => {
  const r = byPillar([
    { pillar: "Expertise", impressions: 1000, engagements: 60 }, { pillar: "Expertise", impressions: 1000, engagements: 40 },
    { pillar: "Coulisses", impressions: 1000, engagements: 30 }, { pillar: null, impressions: 1000, engagements: 90 }, { pillar: "Coulisses", impressions: null, engagements: null },
  ]);
  assert.deepEqual(r.map((x) => [x.name, x.posts, x.rate]), [["Expertise", 2, 0.05], ["Coulisses", 1, 0.03]]);
});
test("le rapport et la page de partage affichent la lecture comparée", () => {
  const body = fs.readFileSync(new URL("../components/MonthlyReportBody.js", import.meta.url), "utf8");
  assert.match(body, /data-testid="report-headlines"/);
  assert.match(body, /data-testid="report-pillars"/);
  const m = fs.readFileSync(new URL("../lib/reports/monthly.js", import.meta.url), "utf8");
  assert.match(m, /insights,/);
});
