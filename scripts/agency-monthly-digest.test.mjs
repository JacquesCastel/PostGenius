import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { monthlyDigestContent } from "../lib/reports/portfolio.js";

const rows = [
  { id: "a", name: "Alpha", published: 4, impressions: 1200, flags: [] },
  { id: "b", name: "Beta", published: 0, impressions: 0, flags: [{ level: 2, label: "Silence depuis 20 jours" }] },
  { id: "c", name: "Gamma", published: 2, impressions: 300, flags: [{ level: 1, label: "Posts en attente du client" }] },
];

test("le bilan met les clients à traiter en premier et résume le mois", () => {
  const c = monthlyDigestContent(rows, "novembre 2026");
  assert.match(c.subject, /1 client à traiter/);
  assert.ok(c.paragraphs[1].indexOf("Beta") < c.paragraphs[1].indexOf("Gamma"));
  assert.match(c.paragraphs[0], /6<\/strong> posts publiés/);
});

test("sans signal : sujet rassurant, pas de bloc d'alertes", () => {
  const c = monthlyDigestContent([rows[0]], "novembre 2026");
  assert.match(c.subject, /tout est en ordre/);
  assert.equal(c.paragraphs.some((p) => p.includes("À regarder")), false);
});

test("le job est branché partout", () => {
  const s = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  assert.match(s("lib/engagementEmails.js"), /agencyReports: runAgencyMonthlyDigest/);
  assert.match(s("lib/emailKinds.js"), /equipe-rapport-mensuel/);
  assert.match(s("lib/lifecycleEmails.js"), /agency_monthly: "equipe-rapport-mensuel"/);
  assert.match(s("app/api/admin/emails/automation/route.js"), /agencyReports/);
  assert.match(s("lib/agencyMonthlyDigest.js"), /emailOptOut/);
});

test("le bilan personnel est branché partout", () => {
  const s = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  assert.match(s("lib/engagementEmails.js"), /personalReports: runPersonalMonthlyReports/);
  assert.match(s("lib/emailKinds.js"), /kind: "rapport-mensuel"/);
  assert.match(s("lib/lifecycleEmails.js"), /personal_monthly: "rapport-mensuel"/);
  assert.match(s("app/api/admin/emails/automation/route.js"), /personalReports/);
  const j = s("lib/personalMonthlyReport.js");
  assert.match(j, /emailOptOut: false/);
  assert.match(j, /agencyMembership: null/);
  assert.match(j, /!report\.postsPublished && !report\.networks/);
});
