import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AUDIT_KINDS, auditRecord, parseAuditFilters, auditWhere, csvCell, auditCsv } from "../lib/auditKinds.js";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("nouveaux types d'événements connus et enregistrables", () => {
  for (const k of ["post_scheduled", "post_published", "post_deleted", "linkedin_connected", "linkedin_disconnected", "data_exported"]) {
    assert.ok(AUDIT_KINDS[k], k);
    assert.ok(auditRecord({ agencyId: "a", kind: k }));
  }
});

test("filtres : types inconnus et dates invalides ignorés, fin de période incluse", () => {
  const f = parseAuditFilters(new URLSearchParams("kind=nimporte&actor=BOB@X.fr&from=2026-01-05&to=2026-01-06&target=p1"));
  assert.equal(f.kind, undefined);
  assert.equal(f.actor, "bob@x.fr");
  assert.equal(f.target, "p1");
  assert.equal(f.from.toISOString(), "2026-01-05T00:00:00.000Z");
  assert.equal(f.to.toISOString(), "2026-01-07T00:00:00.000Z");
  assert.deepEqual(parseAuditFilters(new URLSearchParams("from=hier&to=2026-13-45")), {});
  assert.equal(parseAuditFilters(new URLSearchParams("kind=post_published")).kind, "post_published");
});

test("critère de lecture : toujours limité à l'organisation", () => {
  const w = auditWhere("ag1", parseAuditFilters(new URLSearchParams("kind=post_published&target=p1")));
  assert.equal(w.agencyId, "ag1");
  assert.equal(w.kind, "post_published");
  assert.equal(w.targetId, "p1");
  assert.equal(auditWhere("ag1", {}).agencyId, "ag1");
});

test("CSV : formules neutralisées, guillemets et séparateurs protégés", () => {
  assert.equal(csvCell("=SOMME(A1)"), `"'=SOMME(A1)"`);
  assert.equal(csvCell("+33612345678"), `"'+33612345678"`);
  assert.equal(csvCell('a"b'), '"a""b"');
  assert.equal(csvCell("a;b"), '"a;b"');
  assert.equal(csvCell(null), "");
  assert.equal(csvCell({ x: 1 }), '"{""x"":1}"');
  const csv = auditCsv([{ at: "2026-01-05T10:00:00.000Z", label: "Post publié", kind: "post_published", actor: "=cmd@x.fr", target: { type: "post", id: "p1" }, meta: { validateurs: ["v@x.fr"] } }]);
  assert.ok(csv.startsWith("\uFEFF"));
  assert.match(csv, /2026-01-05T10:00:00.000Z;Post publié;post_published;"'=cmd@x.fr";post;p1;/);
  assert.equal(csv.trim().split("\r\n").length, 2);
});

test("la route : réservée à audit.read, export CSV tracé, 200 lignes au plus à l'écran", () => {
  const r = src("app/api/agency/audit/route.js");
  assert.match(r, /can\(auth\.role, "audit\.read"\)/);
  assert.match(r, /format"\) === "csv"/);
  assert.match(r, /kind: "data_exported"/);
  assert.match(r, /Math\.min\(.*200\)/);
});

test("événements branchés : programmation, publication (validateurs), suppression, LinkedIn, export", () => {
  assert.match(src("app/api/drafts/[id]/route.js"), /kind: "post_scheduled"/);
  assert.match(src("app/api/drafts/[id]/route.js"), /recordPublicationAudit\(d, "manuel"/);
  assert.match(src("app/api/drafts/[id]/route.js"), /kind: "post_deleted"/);
  assert.match(src("lib/scheduler.js"), /recordPublicationAudit\(draft, "planificateur"\)/);
  assert.match(src("lib/auditPost.js"), /validateurs/);
  assert.match(src("app/api/linkedin/logout/route.js"), /linkedin_disconnected/);
  assert.match(src("app/api/linkedin/callback/route.js"), /linkedin_connected/);
  assert.match(src("app/api/account/export/route.js"), /data_exported/);
  // l'auteur est la personne connectée, jamais le client impersonné
  assert.match(src("lib/audit.js"), /\.userId \?\? null/);
});

test("aucun changement de schéma ni purge", () => {
  assert.doesNotMatch(src("lib/audit.js"), /auditEvent\.delete/);
});

test("la page visée est gardée dans la trace des posts programmés, publiés et supprimés", () => {
  assert.match(src("lib/auditPost.js"), /export async function pageOfTarget/);
  assert.match(src("lib/auditPost.js"), /pageOfTarget\(draft\.userId, draft\.target\)/);
  const r = src("app/api/drafts/[id]/route.js");
  assert.equal((r.match(/pageOfTarget\(/g) ?? []).length, 2);
  assert.match(src("app/app/page.js"), /pageNom/);
});
