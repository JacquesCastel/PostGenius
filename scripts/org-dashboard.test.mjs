import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeDays, periodOf, weekStart, weeksOf, groupKey, summarizeDashboard, measureOf, pickLatestMeasure, confidenceOf, MIN_MEASURED } from "../lib/orgDashboardCore.js";
import { can } from "../lib/orgRoles.js";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const NOW = new Date("2026-12-19T12:00:00Z");
const PAGE = "urn:li:organization:111";
const PAGE2 = "urn:li:organization:222";

test("périodes : seules 7, 30, 90 et 365 jours sont permises", () => {
  assert.equal(normalizeDays("7"), 7);
  assert.equal(normalizeDays(90), 90);
  assert.equal(normalizeDays("12"), 30);
  assert.equal(normalizeDays(undefined), 30);
  assert.equal(periodOf(30, NOW).from.toISOString(), "2026-11-19T12:00:00.000Z");
});

test("semaines : lundi UTC, sans trou", () => {
  assert.equal(weekStart("2026-12-19T12:00:00Z"), "2026-12-14"); // samedi → lundi 14
  assert.equal(weekStart("2026-12-14T00:00:00Z"), "2026-12-14");
  assert.equal(weekStart("2026-12-20T23:59:00Z"), "2026-12-14"); // dimanche
  const w = weeksOf(new Date("2026-12-01T00:00:00Z"), new Date("2026-12-19T00:00:00Z"));
  assert.deepEqual(w, ["2026-11-30", "2026-12-07", "2026-12-14"]);
});

test("regroupement : page LinkedIn ou voix personnelle du compte", () => {
  assert.equal(groupKey({ target: PAGE, userId: "u1" }), PAGE);
  assert.equal(groupKey({ target: "person", userId: "u1" }), "person:u1");
  assert.equal(groupKey({ target: null, userId: "u2" }), "person:u2");
  assert.equal(groupKey({ target: "instagram", userId: "u2" }), "person:u2");
});

const drafts = [
  { id: "1", userId: "u1", target: PAGE, status: "publié", publishedAt: "2026-12-15T10:00:00Z" },
  { id: "2", userId: "u1", target: PAGE, status: "publié", publishedAt: "2026-12-02T10:00:00Z" },
  { id: "3", userId: "u1", target: PAGE, status: "publié", publishedAt: "2026-09-01T10:00:00Z" }, // hors période
  { id: "4", userId: "u1", target: PAGE, status: "à valider", publishedAt: null },
  { id: "5", userId: "u2", target: "person", status: "publié", publishedAt: "2026-12-10T10:00:00Z" },
  { id: "6", userId: "u2", target: "person", status: "erreur", publishedAt: null },
  { id: "7", userId: "u2", target: PAGE2, status: "brouillon", publishedAt: null }, // ni publié, ni en attente, ni en erreur
  { id: "8", userId: "u2", target: PAGE2, status: "programmé", publishedAt: null },
];
const accounts = { u1: { name: "Acme", email: "a@x.fr" }, u2: { name: "", email: "alice@x.fr" } };
const pages = { [PAGE]: "Acme SA" };

test("totaux : publiés dans la période, en attente et en erreur à ce jour", () => {
  const r = summarizeDashboard({ drafts, accounts, pages, days: 30, now: NOW });
  assert.deepEqual(r.totals, { published: 3, pending: 1, error: 1 });
  assert.equal(r.period.days, 30);
});

test("par semaine : la courbe couvre la période, total égal aux publiés", () => {
  const r = summarizeDashboard({ drafts, accounts, pages, days: 30, now: NOW });
  assert.equal(r.weeks.reduce((s, w) => s + w.published, 0), r.totals.published);
  assert.equal(r.weeks.find((w) => w.week === "2026-12-14").published, 1);
  assert.equal(r.weeks.find((w) => w.week === "2026-12-07").published, 1);
  assert.ok(r.weeks.length >= 5);
});

test("par page et par voix : libellés lisibles, tri par posts publiés", () => {
  const r = summarizeDashboard({ drafts, accounts, pages, days: 30, now: NOW });
  assert.deepEqual(r.rows.map((x) => x.label), ["Acme SA", "alice@x.fr · voix personnelle"]);
  assert.equal(r.rows[0].published, 2);
  assert.equal(r.rows[0].pending, 1);
  assert.equal(r.rows[1].error, 1);
  assert.equal(r.rows[0].kind, "page");
  assert.equal(r.rows[1].kind, "voix");
  // page sans nom connu
  const x = summarizeDashboard({ drafts: [drafts[0]], accounts, pages: {}, days: 30, now: NOW });
  assert.equal(x.rows[0].label, "Page LinkedIn");
});

test("filtre par page ou par voix", () => {
  assert.deepEqual(summarizeDashboard({ drafts, accounts, pages, days: 30, now: NOW, page: PAGE }).totals, { published: 2, pending: 1, error: 0 });
  assert.deepEqual(summarizeDashboard({ drafts, accounts, pages, days: 30, now: NOW, page: "person:u2" }).totals, { published: 1, pending: 0, error: 1 });
  assert.deepEqual(summarizeDashboard({ drafts, accounts, pages, days: 30, now: NOW, page: "inconnue" }).totals, { published: 0, pending: 0, error: 0 });
});

test("organisation vide : zéros, jamais d'erreur", () => {
  const r = summarizeDashboard({ days: 7, now: NOW });
  assert.deepEqual(r.totals, { published: 0, pending: 0, error: 0 });
  assert.deepEqual(r.rows, []);
  assert.ok(r.weeks.length >= 1);
});

test("droits : propriétaire et administrateurs seulement", () => {
  assert.equal(can("owner", "dashboard.read"), true);
  assert.equal(can("admin", "dashboard.read"), true);
  for (const r of ["editor", "validator", "reader", "member", "inconnu", undefined]) assert.equal(can(r, "dashboard.read"), false, String(r));
});

test("route et lecture : cloisonnement par organisation et par client affecté", () => {
  const r = src("app/api/agency/dashboard-org/route.js");
  assert.match(r, /can\(auth\.role, "dashboard\.read"\)/);
  assert.match(r, /clientWhere: clientScope\(auth\)/);
  assert.match(r, /restrictedUserId: auth\.restricted \? auth\.userId : null/);
  const l = src("lib/orgDashboard.js");
  assert.match(l, /prisma\.user\.findMany\(\{ where: \{ agencyId, \.\.\.clientWhere \}/);
  assert.match(l, /prisma\.agencyMember\.findMany\(\{ where: \{ agencyId,/);
  assert.match(l, /userId: \{ in: ids \}/);
});

test("aucun changement de schéma dans cette tranche", () => {
  assert.doesNotMatch(src("lib/orgDashboard.js"), /\.(create|update|delete|upsert)\(/);
});

// ---- Tranche 2 : résultats LinkedIn et niveau de confiance ----

test("mesure : réactions = j'aime + commentaires + partages ; sans impressions, pas de mesure", () => {
  assert.deepEqual(measureOf({ impressions: 100, likes: 5, comments: 2, shares: 1 }), { impressions: 100, reactions: 8 });
  assert.deepEqual(measureOf({ impressions: 10, likes: null }), { impressions: 10, reactions: 0 });
  assert.equal(measureOf({ impressions: 0, likes: 3 }), null);
  assert.equal(measureOf({ impressions: null }), null);
  assert.equal(measureOf(undefined), null);
});

test("mesure la plus récente : J+7 prime sur J+1", () => {
  const best = pickLatestMeasure([
    { draftId: "a", offsetHours: 24, impressions: 50 },
    { draftId: "a", offsetHours: 168, impressions: 120 },
    { draftId: "b", offsetHours: 24, impressions: 30 },
  ]);
  assert.equal(best.a.impressions, 120);
  assert.equal(best.b.impressions, 30);
  assert.deepEqual(pickLatestMeasure(undefined), {});
});

test("confiance : seuil de 8 posts mesurés, comme le coach", () => {
  assert.equal(MIN_MEASURED, 8);
  const low = confidenceOf({ measured: 5, impressions: 500, reactions: 50 });
  assert.equal(low.enough, false);
  assert.equal(low.needed, 3);
  assert.equal(low.rate, null);
  const ok = confidenceOf({ measured: 8, impressions: 1000, reactions: 50 });
  assert.equal(ok.enough, true);
  assert.equal(ok.needed, 0);
  assert.equal(ok.rate, 0.05);
  const none = confidenceOf({ measured: 0, impressions: 0, reactions: 0 });
  assert.equal(none.impressions, null);
  assert.equal(none.reactions, null);
});

function many(n, target = PAGE, userId = "u1") {
  return Array.from({ length: n }, (_, i) => ({ id: `m${target}${i}`, userId, target, status: "publié", publishedAt: "2026-12-10T10:00:00Z" }));
}

test("tableau : impressions et réactions par page, avec le nombre de posts mesurés", () => {
  const ds = [...many(3), ...many(2, "person", "u2")];
  const perf = {};
  for (const d of ds) perf[d.id] = d.target === PAGE ? { impressions: 100, likes: 4, comments: 1, shares: 0 } : null;
  perf[ds[0].id] = null; // un post de la page jamais mesuré
  delete perf[ds[3].id];
  const r = summarizeDashboard({ drafts: ds, accounts, pages, perf, days: 30, now: NOW });
  const page = r.rows.find((x) => x.kind === "page");
  assert.equal(page.published, 3);
  assert.equal(page.measured, 2);
  assert.equal(page.impressions, 200);
  assert.equal(page.reactions, 10);
  assert.equal(page.enough, false);
  assert.equal(page.needed, 6);
  assert.equal(page.rate, null);
  const voix = r.rows.find((x) => x.kind === "voix");
  assert.equal(voix.measured, 0);
  assert.equal(voix.impressions, null); // « pas de mesure », pas un zéro
  assert.equal(r.results.measured, 2);
  assert.equal(r.results.enough, false);
});

test("à 8 posts mesurés, le taux de réaction apparaît ; la courbe porte aussi les impressions", () => {
  const ds = many(8);
  const perf = Object.fromEntries(ds.map((d) => [d.id, { impressions: 200, likes: 8, comments: 1, shares: 1 }]));
  const r = summarizeDashboard({ drafts: ds, accounts, pages, perf, days: 30, now: NOW });
  assert.equal(r.results.enough, true);
  assert.equal(r.results.impressions, 1600);
  assert.equal(r.results.rate, 0.05);
  assert.equal(r.rows[0].rate, 0.05);
  assert.equal(r.weeks.reduce((s, w) => s + w.impressions, 0), 1600);
  assert.equal(r.weeks.reduce((s, w) => s + w.published, 0), 8);
});

test("une mesure d'un post hors période ou non publié n'est jamais comptée", () => {
  const ds = [{ id: "x", userId: "u1", target: PAGE, status: "à valider", publishedAt: null }, { id: "y", userId: "u1", target: PAGE, status: "publié", publishedAt: "2026-06-01T10:00:00Z" }];
  const perf = { x: { impressions: 999 }, y: { impressions: 999 } };
  const r = summarizeDashboard({ drafts: ds, accounts, pages, perf, days: 30, now: NOW });
  assert.equal(r.results.measured, 0);
  assert.equal(r.results.impressions, null);
});

test("lecture : mesures lues par paquets, uniquement les posts publiés de l'organisation", () => {
  const l = src("lib/orgDashboard.js");
  assert.match(l, /prisma\.postPerformance\.findMany\(\{ where: \{ draftId: \{ in: publishedIds\.slice\(i, i \+ 1000\)/);
  assert.match(l, /pickLatestMeasure\(measures\)/);
});

// ---- Tranche 3 : délai de validation et circuit ----
import { validationHours, delayOf, stepCounts } from "../lib/orgDashboardCore.js";
import { requestedFields } from "../lib/reviewRequested.js";

const P30 = periodOf(30, NOW);

test("date de demande : posée seulement quand le post passe « à valider »", () => {
  const d = new Date("2026-12-01T10:00:00Z");
  assert.deepEqual(requestedFields("à valider", d), { reviewRequestedAt: d });
  for (const s of ["brouillon", "programmé", "publié", "erreur", undefined]) assert.deepEqual(requestedFields(s), {}, String(s));
});

test("délai : demande → validation complète, jamais négatif, jamais sans date de demande", () => {
  const ok = { reviewState: "approved", reviewRequestedAt: "2026-12-10T08:00:00Z", reviewedAt: "2026-12-10T14:30:00Z" };
  assert.equal(validationHours(ok, P30), 6.5);
  assert.equal(validationHours({ ...ok, reviewRequestedAt: null }, P30), null); // ancien post
  assert.equal(validationHours({ ...ok, reviewState: "changes" }, P30), null);
  assert.equal(validationHours({ ...ok, reviewedAt: "2026-12-09T00:00:00Z" }, P30), null); // incohérent
  assert.equal(validationHours({ ...ok, reviewedAt: "2026-06-10T14:30:00Z", reviewRequestedAt: "2026-06-10T08:00:00Z" }, P30), null); // hors période
  assert.equal(validationHours(undefined, P30), null);
});

test("délai moyen et médian, avec confiance à 8 posts", () => {
  assert.deepEqual(delayOf([]), { n: 0, avgHours: null, medianHours: null, enough: false, needed: 8 });
  const d = delayOf([2, 4, 12]);
  assert.equal(d.n, 3);
  assert.equal(d.avgHours, 6);
  assert.equal(d.medianHours, 4);
  assert.equal(d.enough, false);
  assert.equal(delayOf([1, 1, 1, 1, 1, 1, 1, 1]).enough, true);
  assert.equal(delayOf(undefined).n, 0);
});

test("tableau : délai par page, posts sans date de demande non comptés, étapes à ce jour", () => {
  const ds = [
    { id: "a", userId: "u1", target: PAGE, status: "publié", publishedAt: "2026-12-12T10:00:00Z", reviewState: "approved", reviewRequestedAt: "2026-12-10T08:00:00Z", reviewedAt: "2026-12-10T10:00:00Z" },
    { id: "b", userId: "u1", target: PAGE, status: "publié", publishedAt: "2026-12-13T10:00:00Z", reviewState: "approved", reviewRequestedAt: null, reviewedAt: "2026-12-11T10:00:00Z" },
    { id: "c", userId: "u1", target: PAGE, status: "programmé", publishedAt: null, reviewState: "approved", reviewRequestedAt: "2026-12-17T08:00:00Z", reviewedAt: "2026-12-17T20:00:00Z" },
    { id: "d", userId: "u1", target: PAGE, status: "à valider", publishedAt: null, reviewState: null },
    { id: "e", userId: "u2", target: "person", status: "brouillon", publishedAt: null },
  ];
  const r = summarizeDashboard({ drafts: ds, accounts, pages, days: 30, now: NOW });
  assert.deepEqual(r.stages, { drafted: 1, inReview: 1, validated: 1, published: 2 });
  assert.equal(r.delay.n, 2); // a (2 h) et c (12 h) ; b n'a pas de date de demande
  assert.equal(r.delay.avgHours, 7);
  const page = r.rows.find((x) => x.kind === "page");
  assert.equal(page.delay.n, 2);
  assert.equal(r.rows.find((x) => x.kind === "voix"), undefined); // un brouillon seul ne crée pas de ligne
  assert.deepEqual(r.totals, { published: 2, pending: 1, error: 0 });
});

test("étapes : l'étape qui retient le plus de posts passe en premier", () => {
  const wf = { steps: [{ id: "s1", name: "Relecture", condition: "always", role: "validator", userIds: [], quorum: 1 }, { id: "s2", name: "Direction", condition: "always", role: "admin", userIds: [], quorum: 1 }] };
  const t = "texte";
  const a1 = { id: "1", text: t, reviewFlow: null, reviewRequestedAt: "2026-12-10T00:00:00Z" };
  const a2 = { id: "2", text: t, reviewFlow: null, reviewRequestedAt: "2026-12-19T11:00:00Z" };
  const res = stepCounts([a1, a2], wf, NOW);
  assert.equal(res[0].name, "Relecture");
  assert.equal(res[0].count, 2);
  assert.equal(res[0].waiting, 1);
  assert.deepEqual(stepCounts([a1], null, NOW), [{ name: "Validation", count: 1, waiting: 1 }]);
  assert.deepEqual(stepCounts([], wf, NOW), []);
});

test("la date de demande est posée partout où un post passe « à valider », et le schéma est additif", () => {
  assert.match(src("prisma/schema.prisma"), /reviewRequestedAt DateTime\?/);
  const sites = ["app/api/events/[id]/photo/route.js", "app/api/events/[id]/generate/route.js", "app/api/drafts/[id]/route.js", "app/api/agency/posts/[id]/route.js", "lib/campaignPlanStore.js", "lib/scheduler.js", "lib/campaign.js", "lib/repurpose.js", "lib/directPosts.js"];
  for (const f of sites) assert.match(src(f), /requestedFields\(/, f);
  assert.equal((src("lib/campaignPlanStore.js").match(/requestedFields\(/g) ?? []).length >= 3, true);
});

test("l'écran affiche le délai, le circuit par étape et « non disponible » sans donnée", () => {
  const p = src("app/app/page.js");
  assert.match(p, /Délai moyen de validation/);
  assert.match(p, /Non disponible/);
  assert.match(p, /data-testid="org-circuit"/);
  assert.match(p, /retient le plus de posts/);
});
