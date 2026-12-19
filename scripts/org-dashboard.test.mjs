import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeDays, periodOf, weekStart, weeksOf, groupKey, summarizeDashboard } from "../lib/orgDashboardCore.js";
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
