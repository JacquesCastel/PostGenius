// Vue « tous mes clients » : signaux d'attention, tri et synthèse.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { attentionFlags, sortByAttention, portfolioSummary } from "../lib/reports/portfolio.js";

const now = new Date("2026-12-10T10:00:00Z");
const ids = (o) => attentionFlags({ now, cur: { postsPublished: 4, totalImpressions: 4000 }, prev: { postsPublished: 4, totalImpressions: 4000 }, lastPublishedAt: new Date("2026-12-08T10:00:00Z"), ...o }).map((f) => f.id);

test("un client actif, sans retard, n'a aucun signal", () => assert.deepEqual(ids({}), []));
test("silence : 14 jours sans publication et rien de programmé", () => {
  assert.deepEqual(ids({ lastPublishedAt: new Date("2026-11-20T10:00:00Z") }), ["silence"]);
  assert.deepEqual(ids({ lastPublishedAt: new Date("2026-11-20T10:00:00Z"), scheduled: 2 }), []);
  assert.deepEqual(ids({ lastPublishedAt: new Date("2026-12-01T10:00:00Z") }), []);
});
test("client sans aucun post : signal « vide » seulement s'il n'y a rien de programmé", () => {
  const e = { cur: { postsPublished: 0, totalImpressions: 0 }, prev: { postsPublished: 0, totalImpressions: 0 }, lastPublishedAt: null };
  assert.deepEqual(ids(e), ["vide"]);
  assert.deepEqual(ids({ ...e, scheduled: 1 }), []);
});
test("modifications demandées (grave) et validation en attente (à surveiller)", () => {
  const f = attentionFlags({ now, cur: { postsPublished: 1, totalImpressions: 0 }, prev: null, lastPublishedAt: new Date("2026-12-09T10:00:00Z"), changeRequests: 2, awaitingClient: 3 });
  assert.deepEqual(f.map((x) => [x.id, x.level]), [["modifications", 2], ["attente", 1]]);
  assert.match(f[0].label, /2 modifications demandées/);
});
test("baisse des impressions : seuil de 25 % et base d'au moins 500", () => {
  assert.deepEqual(ids({ cur: { postsPublished: 4, totalImpressions: 2900 } }), ["baisse"]);
  assert.deepEqual(ids({ cur: { postsPublished: 4, totalImpressions: 3100 } }), []);
  assert.deepEqual(ids({ cur: { postsPublished: 0, totalImpressions: 0 } }), []); // mois vide : pas de doublon avec « silence »
  assert.deepEqual(ids({ cur: { postsPublished: 4, totalImpressions: 10 }, prev: { postsPublished: 4, totalImpressions: 300 } }), []);
});
test("tri : signal grave d'abord, puis nombre de signaux, puis ordre alphabétique", () => {
  const rows = [
    { name: "Zeta", flags: [] }, { name: "Alpha", flags: [] },
    { name: "Béta", flags: [{ level: 1 }] }, { name: "Gamma", flags: [{ level: 2 }] }, { name: "Delta", flags: [{ level: 1 }, { level: 1 }] },
  ];
  assert.deepEqual(sortByAttention(rows).map((r) => r.name), ["Gamma", "Delta", "Béta", "Alpha", "Zeta"]);
});
test("synthèse du portefeuille", () => {
  const s = portfolioSummary([{ published: 3, impressions: 100, flags: [{ level: 2 }] }, { published: 2, impressions: 50, flags: [{ level: 1 }] }, { published: 5, impressions: 10, flags: [] }]);
  assert.deepEqual(s, { total: 3, urgent: 1, watch: 1, ok: 1, published: 10, impressions: 160 });
});
test("la route et l'écran exposent la vue", () => {
  const route = fs.readFileSync(new URL("../app/api/agency/followup/route.js", import.meta.url), "utf8");
  assert.match(route, /sortByAttention\(rows\)/);
  assert.match(route, /summary: portfolioSummary/);
  const page = fs.readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");
  assert.match(page, /data-testid="followup-summary"/);
  assert.match(page, /data-testid="followup-flags"/);
});
