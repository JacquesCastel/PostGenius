import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cleanCompetitor, cleanEntry, perPost, benchmark, isMonth } from "../lib/competitors.js";

test("un concurrent a un nom et, s'il y a un lien, il vient de LinkedIn", () => {
  assert.equal(cleanCompetitor({ name: "  Acme  " }).name, "Acme");
  assert.equal(cleanCompetitor({ name: "Acme", url: "linkedin.com/company/acme" }).url, "https://linkedin.com/company/acme");
  assert.ok(cleanCompetitor({ name: "Acme", url: "https://evil.example/x" }).error);
  assert.ok(cleanCompetitor({ name: " " }).error);
});

test("une saisie exige un mois valide et au moins un chiffre positif", () => {
  assert.ok(isMonth("2026-11") && !isMonth("2026-13"));
  assert.ok(cleanEntry({ month: "2026-13", posts: 3 }).error);
  assert.ok(cleanEntry({ month: "2026-11" }).error);
  assert.ok(cleanEntry({ month: "2026-11", posts: -2 }).error);
  const e = cleanEntry({ month: "2026-11", followers: "1200", posts: 4, reactions: "", comments: 10 });
  assert.deepEqual([e.followers, e.posts, e.reactions, e.comments], [1200, 4, null, 10]);
});

test("interactions par post", () => {
  assert.equal(perPost({ posts: 4, reactions: 30, comments: 10 }), 10);
  assert.equal(perPost({ posts: 0, reactions: 30 }), null);
  assert.equal(perPost({ posts: 4 }), null);
});

test("la comparaison résume le mois et l'évolution des abonnés", () => {
  const comps = [
    { id: "a", name: "Alpha", entries: [{ month: "2026-11", followers: 1100, posts: 8, reactions: 400, comments: 80 }, { month: "2026-10", followers: 1000 }] },
    { id: "b", name: "Beta", entries: [] },
  ];
  const b = benchmark({ posts: 4, engagements: 120 }, comps, "2026-11");
  assert.equal(b.rows[0].followersChange, 100);
  assert.equal(b.own.perPost, 30);
  assert.match(b.headlines.join(" "), /4 posts ce mois-ci, contre 8/);
  assert.match(b.headlines.join(" "), /Alpha obtient 60 interactions par post, contre 30/);
  assert.match(b.headlines.join(" "), /Alpha gagne 100 abonnés/);
  assert.equal(b.rows[1].posts, null);
});

test("l'API et l'écran sont branchés, chaque route filtre par utilisateur", () => {
  const s = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  for (const f of ["app/api/competitors/route.js", "app/api/competitors/[id]/route.js", "app/api/competitors/[id]/entries/route.js"]) {
    assert.match(s(f), /getEffectiveUserId/);
    assert.match(s(f), /Non connecté/);
  }
  assert.match(s("app/api/competitors/[id]/route.js"), /where: \{ id, userId \}/);
  assert.match(s("prisma/schema.prisma"), /model CompetitorEntry/);
  assert.match(s("app/app/page.js"), /<CompetitorsPanel showToast/);
});
