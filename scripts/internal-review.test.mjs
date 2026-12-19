import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { textHash, isValidated, reviewStatus, blocksPublication, approvalFields, changesFields, resetFields } from "../lib/internalReviewCore.js";
import { can } from "../lib/orgRoles.js";
import { isAuditKind } from "../lib/auditKinds.js";

const lire = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("validation interne : un post validé le reste tant que son texte ne change pas", () => {
  const d = { text: "Mon post", ...approvalFields({ text: "Mon post" }, "u1") };
  assert.equal(isValidated(d), true);
  assert.equal(isValidated({ ...d, text: "Mon post modifié" }), false, "texte modifié : validation caduque");
  assert.equal(isValidated({ ...d, text: "  Mon post  " }), true, "espaces de bord ignorés");
  assert.equal(reviewStatus({ ...d, text: "Autre" }, true), "stale");
  assert.equal(reviewStatus(d, true), "approved");
  assert.equal(reviewStatus(d, false), "not_required");
});

test("validation interne : états et blocage", () => {
  assert.equal(isValidated(null), false);
  assert.equal(isValidated({ text: "x" }), false);
  assert.equal(isValidated({ text: "x", reviewState: "approved" }), false, "approuvé sans empreinte : refusé");
  assert.equal(isValidated({ text: "x", reviewState: "changes", reviewedTextHash: textHash("x") }), false);
  assert.equal(reviewStatus({ text: "x", ...changesFields("Corriger le chiffre", "u2") }, true), "changes");
  assert.equal(reviewStatus({ text: "x" }, true), "pending");
  assert.equal(isValidated({ text: "x", clientApprovedAt: new Date() }), true, "validation du client final (lien privé) : reste valable");
  assert.equal(blocksPublication({ text: "x" }, true), true);
  assert.equal(blocksPublication({ text: "x" }, false), false);
});

test("validation interne : champs écrits", () => {
  const a = approvalFields({ text: "T" }, "u1", new Date("2026-12-19T10:00:00Z"));
  assert.equal(a.reviewState, "approved");
  assert.equal(a.reviewedById, "u1");
  assert.equal(a.reviewedTextHash, textHash("T"));
  const c = changesFields("  À revoir  ", "u2");
  assert.equal(c.reviewNote, "À revoir");
  assert.equal(c.reviewedTextHash, null);
  assert.equal(changesFields("x".repeat(5000), "u2").reviewNote.length, 1000);
  assert.deepEqual(Object.values(resetFields()), [null, null, null, null, null]);
});

test("droits : valider = propriétaire, administrateur, validateur ; régler la règle = propriétaire, administrateur", () => {
  for (const r of ["owner", "admin", "validator"]) assert.ok(can(r, "posts.review"), r);
  for (const r of ["editor", "member", "reader"]) assert.ok(!can(r, "posts.review"), r);
  assert.ok(can("owner", "review.configure") && can("admin", "review.configure"));
  assert.ok(!can("validator", "review.configure") && !can("editor", "review.configure"));
});

test("audit : les événements de validation sont connus", () => {
  for (const k of ["post_validated", "post_changes_requested", "review_rule_changed"]) assert.ok(isAuditKind(k), k);
});

test("garde côté serveur : le planificateur et chaque voie de publication vérifient la règle", () => {
  const sch = lire("lib/scheduler.js");
  assert.match(sch, /requiredCache\.get\(draft\.userId\)\.required && !isValidated\(draft, requiredCache\.get\(draft\.userId\)\.workflow\)/);
  assert.match(sch, /status: "à valider", (?:\.\.\.requestedFields\("à valider"\), )?publishError: "Validation interne requise/);
  assert.match(sch, /règle de validation illisible[\s\S]*continue/);
  assert.match(lire("app/api/linkedin/publish/route.js"), /reviewRequiredFor\(userId\)[\s\S]*review_required/);
  assert.match(lire("app/api/instagram/publish/route.js"), /publicationBlocked\(draft\)/);
  assert.match(lire("app/api/instagram/publish/route.js"), /else if \(await reviewRequiredFor\(userId\)\)/);
  assert.match(lire("app/api/drafts/[id]/networks/publish/route.js"), /publicationBlocked\(draft\)/);
  const dr = lire("app/api/drafts/[id]/route.js");
  assert.match(dr, /status === "programmé" && !isValidated/);
  assert.match(dr, /\.\.\.resetFieldsDb\(\)/);
});

test("route de validation : droits, commentaire, statut, audit, notification", () => {
  const r = lire("app/api/agency/posts/[id]/review/route.js");
  assert.match(r, /can\(auth\.role, "posts\.review"\) \|\| \(!rule\.required && can\(auth\.role, "posts\.write"\)\)/);
  assert.match(r, /Dites ce qu'il faut modifier/);
  assert.match(r, /draft\.status !== "à valider"/);
  assert.match(r, /post_validated/);
  assert.match(r, /post_changes_requested/);
  assert.match(r, /notifyAgency/);
  const ag = lire("app/api/agency/posts/[id]/route.js");
  assert.match(ag, /rule\.required[\s\S]*posts\.review[\s\S]*review_forbidden/);
  assert.match(ag, /resetFieldsDb\(\)/);
});

test("lecture seule : un validateur peut valider (route dédiée) et rien d'autre", () => {
  const mw = lire("middleware.js");
  assert.match(mw, /agency\\\/posts\\\/\[\^\/\]\+\\\/review/);
  const m = mw.match(/READONLY_ALLOWED = (\/.*\/);/)[1];
  const re = new RegExp(m.slice(1, -1));
  assert.ok(re.test("/api/agency/posts/abc123/review"));
  assert.ok(!re.test("/api/agency/posts/abc123"));
  assert.ok(!re.test("/api/agency/posts/abc/123/review"));
  assert.ok(re.test("/api/auth/logout") && re.test("/api/agency/impersonate"));
});

test("règle d'organisation : désactivée par défaut, réglage réservé, comptes personnels non concernés", () => {
  assert.match(lire("prisma/schema.prisma"), /requireInternalReview Boolean @default\(false\)/);
  const s = lire("app/api/agency/review-settings/route.js");
  assert.match(s, /can\(auth\.role, "review\.configure"\)[\s\S]*403/);
  assert.match(s, /review_rule_changed/);
  const lib = lire("lib/internalReview.js");
  assert.match(lib, /select: \{ agencyId: true \} \}\)/);
  assert.doesNotMatch(lib, /agencyMembership/);
});
