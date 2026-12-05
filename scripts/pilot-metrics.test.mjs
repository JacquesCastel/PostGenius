import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { computePilotMetrics } from "../lib/pilotMetrics.js";

const NOW = Date.parse("2027-02-01T12:00:00Z");
const d = (days, h = 0) => new Date(NOW - days * 86400000 + h * 3600000).toISOString();
const pseudo = (id) => `p-${id}`;
const users = [
  { id: "a", createdAt: d(20), emailVerifiedAt: d(20), emailVerificationRequired: true },
  { id: "b", createdAt: d(10), emailVerifiedAt: null, emailVerificationRequired: false },
  { id: "c", createdAt: d(3), emailVerifiedAt: null, emailVerificationRequired: true },
];
const drafts = [
  { userId: "a", createdAt: d(20, 2), status: "publié", publishedAt: d(19) },
  { userId: "a", createdAt: d(15), status: "programmé", publishedAt: null },
  { userId: "a", createdAt: d(5), status: "brouillon", publishedAt: null },
  { userId: "b", createdAt: d(9), status: "brouillon", publishedAt: null },
];
const campaigns = [{ userId: "a" }, { userId: "a" }];
const activeEvents = [{ userId: "a", createdAt: d(20) }, { userId: "a", createdAt: d(12) }, { userId: "a", createdAt: d(2) }, { userId: "b", createdAt: d(10) }];
const aiCostEur = new Map([["a", 0.5], ["b", 0.1]]);
const r = computePilotMetrics({ users, drafts, campaigns, activeEvents, aiCostEur, now: NOW, pseudo });
const by = (p) => r.participantsRows.find((x) => x.participant === `p-${p}`);

test("activation, délai avant première valeur, validations, campagnes", () => {
  assert.equal(r.participants, 3);
  assert.equal(by("a").activated, true); assert.equal(by("c").activated, false);
  assert.equal(by("a").hoursToFirstPost, 2); assert.equal(by("c").hoursToFirstPost, null);
  assert.equal(by("a").validations, 2); assert.equal(by("a").published, 1); assert.equal(by("b").validations, 0);
  assert.equal(by("a").campaigns, 2);
  assert.equal(r.cohort.activationRate, 0.667); assert.equal(r.cohort.validationRate, 0.333); assert.equal(r.cohort.campaignsCreated, 2);
});

test("rétention : mesurable seulement si le délai est écoulé", () => {
  assert.equal(by("a").retainedD7, true); assert.equal(by("a").retainedD14, true);
  assert.equal(by("b").retainedD7, false); assert.equal(by("b").retainedD14, null);
  assert.equal(by("c").retainedD7, null);
  assert.equal(r.cohort.retentionD7.measurable, 2); assert.equal(r.cohort.retentionD7.rate, 0.5);
  assert.equal(r.cohort.retentionD14.measurable, 1);
});

test("coût IA par participant et fréquence", () => {
  assert.equal(r.cohort.aiCostEur.total, 0.6); assert.equal(by("a").aiCostEur, 0.5);
  assert.equal(by("a").activeDays, 3); assert.ok(by("a").frequency > 0 && by("a").frequency <= 1);
});

test("pseudonymisé : ni e-mail, ni nom, ni identifiant brut dans la sortie", () => {
  const out = JSON.stringify(computePilotMetrics({ users: users.map((u) => ({ ...u, email: "x@y.z", name: "Nom" })), drafts, campaigns, activeEvents, aiCostEur, now: NOW, pseudo: (id) => `h${id.charCodeAt(0)}` }));
  assert.ok(!/x@y\.z|Nom/.test(out));
  assert.ok(!/"participant":"[abc]"/.test(out));
});

test("la route est réservée aux administrateurs et ne sélectionne ni e-mail ni nom", () => {
  const src = fs.readFileSync(new URL("../app/api/admin/pilot-metrics/route.js", import.meta.url), "utf8");
  assert.ok(src.includes("requireAdmin"));
  assert.ok(!/email: true|name: true/.test(src));
});
