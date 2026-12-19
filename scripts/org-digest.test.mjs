import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { orgDigestContent, previousMonth, parisNow } from "../lib/orgDigestCore.js";
import { dashboardCsv } from "../lib/orgDashboardCsv.js";
import { summarizeDashboard } from "../lib/orgDashboardCore.js";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const NOW = new Date("2026-12-02T09:00:00Z");
const PAGE = "urn:li:organization:111";

function data(measuredCount) {
  const ds = Array.from({ length: Math.max(measuredCount, 2) }, (_, i) => ({ id: `d${i}`, userId: "u1", target: PAGE, status: "publié", publishedAt: "2026-11-10T10:00:00Z", reviewState: "approved", reviewRequestedAt: "2026-11-09T08:00:00Z", reviewedAt: "2026-11-09T14:00:00Z" }));
  const perf = Object.fromEntries(ds.slice(0, measuredCount).map((d) => [d.id, { impressions: 100, likes: 4, comments: 1, shares: 0 }]));
  return summarizeDashboard({ drafts: ds, accounts: { u1: { name: "Acme", email: "a@x.fr" } }, pages: { [PAGE]: "Acme SA" }, perf, now: new Date("2026-12-02T00:00:00Z"), range: { from: new Date("2026-11-01T00:00:00Z"), to: new Date("2026-12-01T00:00:00Z") } });
}

test("mois écoulé : novembre quand on est le 2 décembre, décembre → janvier de l'année précédente", () => {
  const m = previousMonth(NOW);
  assert.equal(m.key, "2026-11");
  assert.equal(m.from.toISOString(), "2026-11-01T00:00:00.000Z");
  assert.equal(m.to.toISOString(), "2026-12-01T00:00:00.000Z");
  assert.equal(previousMonth(new Date("2027-01-02T09:00:00Z")).key, "2026-12");
  assert.equal(parisNow(NOW).day, 2);
});

test("période libre : le tableau de bord compte un mois civil précis", () => {
  const d = data(3);
  assert.equal(d.period.days, 30);
  assert.equal(d.totals.published, 3);
  const hors = summarizeDashboard({ drafts: [{ id: "z", userId: "u1", target: PAGE, status: "publié", publishedAt: "2026-12-05T10:00:00Z" }], range: { from: new Date("2026-11-01T00:00:00Z"), to: new Date("2026-12-01T00:00:00Z") } });
  assert.equal(hors.totals.published, 0);
});

test("bilan : jamais d'impressions sans le nombre de posts mesurés, pas de tendance sous 8", () => {
  const c = orgDigestContent(data(3), "novembre 2026");
  const txt = c.paragraphs.join(" ");
  assert.match(txt, /3 posts publiés/);
  assert.match(txt, /<strong>300 impressions<\/strong>/);
  assert.match(txt, /3 posts mesurés/);
  assert.match(txt, /Pas assez de posts mesurés pour parler de tendance \(3 sur 8 nécessaires\)/);
  assert.doesNotMatch(txt, /Taux de réaction/);
  assert.match(txt, /délai moyen de <strong>6 h<\/strong> sur 3 posts validés/);
  assert.match(c.subject, /novembre 2026/);
});

test("bilan : à 8 posts mesurés, le taux apparaît ; sans mesure, aucun chiffre inventé", () => {
  const ok = orgDigestContent(data(8), "novembre 2026").paragraphs.join(" ");
  assert.match(ok, /Taux de réaction : 5,0 %/);
  const none = orgDigestContent(data(0), "novembre 2026").paragraphs.join(" ");
  assert.match(none, /pas de mesure ce mois-ci/);
  assert.doesNotMatch(none, /impressions et/);
});

test("export CSV : une ligne par page ou voix et un total, cellules vides sans mesure, formules neutralisées", () => {
  const d = data(2);
  d.rows[0].label = "=Acme";
  const csv = dashboardCsv(d);
  const lines = csv.trim().split("\r\n");
  assert.ok(csv.startsWith("\uFEFFPage ou voix;Type;Publiés"));
  assert.equal(lines.length, 3); // en-tête, une page, total
  assert.match(lines[1], /^"'=Acme";page;2;0;0;6;6;2;2;200;10;;non$/);
  assert.match(lines[2], /^Total;;2;0;0;6;6;2;2;200;10;;non$/);
  const vide = dashboardCsv(summarizeDashboard({ drafts: [{ id: "a", userId: "u1", target: PAGE, status: "à valider", publishedAt: null }], days: 30, now: NOW }));
  assert.match(vide.trim().split("\r\n")[1], /^Page LinkedIn;page;0;1;0;;;0;0;;;;non$/);
});

test("branchement : tâche programmée, e-mail déclaré, route CSV réservée au droit et tracée", () => {
  assert.match(src("lib/engagementEmails.js"), /orgReports: runOrgMonthlyDigest/);
  assert.match(src("lib/lifecycleEmails.js"), /org_monthly: "bilan-organisation"/);
  assert.match(src("lib/emailKinds.js"), /kind: "bilan-organisation"/);
  assert.match(src("app/api/admin/emails/automation/route.js"), /org_monthly: "orgReports"/);
  const d = src("lib/orgMonthlyDigest.js");
  assert.match(d, /can\(m\.role, "dashboard\.read"\)/); // seulement ceux qui voient l'écran
  assert.match(d, /sendOnce\(u, `org_monthly:\$\{key\}`/); // une fois par mois et par personne
  assert.match(d, /checkAccess\(u\.id\)/);
  assert.match(d, /restricted \? u\.id : null/); // même cloisonnement que l'écran
  assert.match(d, /Du 1er au 3|p\.day > 3/);
  const r = src("app/api/agency/dashboard-org/route.js");
  assert.ok(r.indexOf('format") === "csv"') > r.indexOf('can(auth.role, "dashboard.read")'));
  assert.match(r, /vue: "résultats"/);
  assert.match(src("app/app/page.js"), /data-testid="org-csv"/);
});
