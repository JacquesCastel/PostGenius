import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLANS, PLAN_IDS, ALL_PLAN_IDS, AGENCY_PLAN_IDS, isAgencyPlan, isPublicPlanId, isPlanId, changeKind, upgradeTarget, gainedFeatures, planOf } from "../lib/plans.js";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("l'offre Entreprise existe mais reste masquée : absente des offres publiques", () => {
  assert.ok(PLANS.entreprise);
  assert.deepEqual(PLAN_IDS, ["essentiel", "pro", "agence"]);
  assert.deepEqual(ALL_PLAN_IDS, ["essentiel", "pro", "agence", "entreprise"]);
  assert.equal(isPublicPlanId("entreprise"), false);
  assert.equal(isPublicPlanId("pro"), true);
  assert.equal(isPlanId("entreprise"), true); // l'administration peut l'attribuer
});

test("décisions du gérant : 149 €, 3 utilisateurs, 5 pages, fonctions de Pro et de l'Agence utiles", () => {
  const e = PLANS.entreprise;
  assert.equal(e.price, 149);
  assert.equal(e.users, 3);
  assert.equal(e.clients, 5);
  assert.equal(e.postsPerMonth, null);
  for (const k of ["campaigns", "veille", "scoring", "orgPublish", "orgStats", "events"]) assert.equal(e[k], true, k);
  // quotas par page : ceux de Pro
  for (const k of ["imagesPerMonth", "knowledgeSources", "voiceMinutesPerMonth", "mediaMinutesPerMonth"]) assert.equal(e[k], PLANS.pro[k], k);
});

test("offres d'organisation : agence et entreprise", () => {
  assert.deepEqual(AGENCY_PLAN_IDS, ["agence", "entreprise"]);
  assert.equal(isAgencyPlan("entreprise"), true);
  assert.equal(isAgencyPlan("agence"), true);
  for (const p of ["pro", "essentiel", undefined, null, "inconnue"]) assert.equal(isAgencyPlan(p), false, String(p));
});

test("classement : l'Entreprise est au-dessus de l'Agence, rien ne change pour les trois offres existantes", () => {
  assert.equal(changeKind({ plan: "agence", interval: "month" }, { plan: "entreprise", interval: "month" }), "upgrade");
  assert.equal(changeKind({ plan: "entreprise", interval: "month" }, { plan: "pro", interval: "month" }), "downgrade");
  assert.equal(changeKind({ plan: "pro", interval: "month" }, { plan: "agence", interval: "month" }), "upgrade");
  assert.equal(changeKind({ plan: "entreprise", interval: "year" }, { plan: "entreprise", interval: "year" }), "same");
  // jamais de proposition de « montée » vers une offre inférieure ou masquée
  assert.equal(upgradeTarget("entreprise", "images"), null);
  assert.equal(upgradeTarget("entreprise", "posts"), null);
  assert.equal(upgradeTarget("agence", "images"), null);
  assert.equal(upgradeTarget("essentiel", "posts"), "pro");
  assert.ok(gainedFeatures("pro", "agence").length > 0);
  assert.equal(planOf({ plan: "entreprise" }).id, "entreprise");
});

test("l'offre masquée ne peut être ni choisie à l'inscription ni payée en ligne", () => {
  assert.match(src("app/api/auth/register/route.js"), /isPublicPlanId\(plan\) \? plan : DEFAULT_PLAN/);
  assert.doesNotMatch(src("app/api/auth/register/route.js"), /isPlanId/);
  assert.match(src("app/api/stripe/checkout/route.js"), /if \(!isPublicPlanId\(plan\)\)/);
  assert.match(src("app/api/admin/users/\[id\]/route.js".replace(/\\/g, "")), /isPlanId\(body\.plan\)/); // l'administration peut l'attribuer
});

test("organisation : création pour l'Entreprise, plafonds lus dans l'offre du propriétaire", () => {
  const a = src("lib/agency.js");
  assert.match(a, /!isAgencyPlan\(user\.plan\)/);
  assert.match(a, /export async function agencyLimits/);
  assert.match(a, /plan\.users \?\? MAX_AGENCY_MEMBERS/);
  assert.match(a, /plan\.clients \?\? MAX_AGENCY_CLIENTS/);
  const t = src("app/api/agency/team/route.js");
  assert.match(t, /limits\.users/);
  assert.doesNotMatch(t, /MAX_AGENCY_MEMBERS/);
  const c = src("app/api/agency/clients/route.js");
  assert.match(c, /limits\.clients/);
  assert.match(c, /plan: limits\.planId/);
  assert.doesNotMatch(c, /MAX_AGENCY_CLIENTS/);
});

test("l'application affiche l'espace de l'organisation pour l'Entreprise comme pour l'Agence", () => {
  const p = src("app/app/page.js");
  assert.match(p, /const agencyHome = isAgencyPlan\(user\?\.plan\)/);
  assert.equal((p.match(/isAgencyPlan\(user\.plan\)/g) ?? []).length, 2);
  assert.match(p, /ALL_PLAN_IDS\.indexOf\(currentPlan\)/);
});

test("pilote Entreprise : offre + durée bornée, sans Stripe", async () => {
  const { pilotGrant, PILOT_MAX_DAYS } = await import("../lib/pilotGrant.js");
  const now = Date.UTC(2026, 11, 19);
  const ok = pilotGrant(60, now);
  assert.equal(ok.ok, true);
  assert.equal(ok.data.plan, "entreprise");
  assert.equal(ok.data.trialEndsAt.getTime(), now + 60 * 86400000);
  for (const bad of [0, -1, 1.5, PILOT_MAX_DAYS + 1, "x", null]) assert.equal(pilotGrant(bad, now).ok, false, String(bad));
});

test("pilote Entreprise : branché sur l'administration, journalisé, refusé sur un compte géré", async () => {
  const { readFileSync } = await import("node:fs");
  const route = readFileSync(new URL("../app/api/admin/users/[id]/route.js", import.meta.url), "utf8");
  assert.match(route, /pilotGrant\(body\.pilotDays\)/);
  assert.match(route, /plan_granted_by_admin/);
  assert.match(route, /target\.agencyId/);
  const kinds = readFileSync(new URL("../lib/auditKinds.js", import.meta.url), "utf8");
  assert.match(kinds, /plan_granted_by_admin:/);
  const page = readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");
  assert.match(page, /data-testid="admin-pilot"/);
});
