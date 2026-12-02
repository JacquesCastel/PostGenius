import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { summarizeCampaigns } from "../lib/campaignStats.js";
import { attributionLabel } from "../lib/attribution.js";

const read = (f) => fs.readFileSync(new URL(f, import.meta.url), "utf8");

test("liens suivis : libellé source / campagne", () => {
  assert.equal(attributionLabel("slack", "freelances"), "slack / freelances");
  assert.equal(attributionLabel("slack", null), "slack");
  assert.equal(attributionLabel(null, "x"), null);
});

test("liens suivis : visites et inscriptions regroupées par lien", () => {
  const v = (day, visitor, path, s, c) => ({ day, visitor, path, utmSource: s, utmCampaign: c });
  const visits = [
    v("2026-12-01", "a", "/", "slack", "freelances"),
    v("2026-12-01", "a", "/tarifs", "slack", "freelances"), // même visiteur, même jour : 1 visiteur, 2 pages vues
    v("2026-12-02", "a", "/", "slack", "freelances"), // même empreinte un autre jour : compte deux fois
    v("2026-12-01", "b", "/", "slack", "freelances"),
    v("2026-12-01", "c", "/tarifs", "linkedin", null),
    v("2026-12-01", "d", "/", null, null), // sans origine : ignorée
  ];
  const users = [
    { signupSource: "slack", signupCampaign: "freelances", subscriptionStatus: "active" },
    { signupSource: "slack", signupCampaign: "freelances", subscriptionStatus: "trialing" },
    { signupSource: "podcast", signupCampaign: null, subscriptionStatus: "none" }, // inscrit sans visite enregistrée
    { signupSource: null, signupCampaign: null, subscriptionStatus: "none" },
  ];
  const { rows, signupsWithoutOrigin } = summarizeCampaigns(visits, users);
  assert.equal(signupsWithoutOrigin, 1);
  const slack = rows.find((r) => r.label === "slack / freelances");
  assert.deepEqual(
    { views: slack.views, visitors: slack.visitors, topPage: slack.topPage, lastDay: slack.lastDay, signups: slack.signups, paying: slack.paying, signupRate: slack.signupRate },
    { views: 4, visitors: 3, topPage: "/", lastDay: "2026-12-02", signups: 2, paying: 1, signupRate: 67 },
  );
  assert.equal(rows.find((r) => r.label === "linkedin").visitors, 1);
  assert.equal(rows.find((r) => r.label === "linkedin").signupRate, null);
  const podcast = rows.find((r) => r.label === "podcast");
  assert.equal(podcast.visitors, 0);
  assert.equal(podcast.signups, 1);
  assert.equal(rows[0].label, "slack / freelances"); // tri : le plus de visiteurs d'abord
  assert.equal(rows.length, 3);
});

test("liens suivis : branchés à la mesure, à l'administration et au menu, sans stockage navigateur", () => {
  assert.match(read("../prisma/schema.prisma"), /utmSource\s+String\?/);
  assert.match(read("../prisma/schema.prisma"), /utmCampaign\s+String\?/);
  assert.match(read("../components/Analytics.js"), /attribution: attributionFromSearch\(window\.location\.search\)/);
  const visit = read("../app/api/site/visit/route.js");
  assert.match(visit, /cleanAttribution\(body\.attribution\)/);
  assert.match(visit, /utmSource: attr\?\.source/);
  assert.match(read("../app/api/admin/tech/links/route.js"), /requireAdmin/);
  assert.match(read("../components/app/ShellV2.js"), /id: "liens", label: "Liens suivis"/);
  const page = read("../app/app/page.js");
  assert.match(page, /view === "liens" && user\.isAdmin/);
  assert.equal((page.match(/id: "liens", label: "Liens suivis"/g) ?? []).length, 3);
  assert.doesNotMatch(read("../lib/campaignStats.js"), /localStorage|sessionStorage|document\.cookie/);
});
