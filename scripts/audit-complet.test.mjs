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

// ---- Tranche 6 : qui fait quoi (création, modification, validation demandée) ----

test("tranche 6 : nouveaux types connus", () => {
  for (const k of ["post_created", "post_edited", "review_requested"]) assert.ok(AUDIT_KINDS[k], k);
});

test("tranche 6 : la création est tracée aux 9 endroits, avec son origine", () => {
  const sites = { "app/api/drafts/route.js": "manuel", "app/api/events/[id]/photo/route.js": "événement", "app/api/events/[id]/generate/route.js": "événement", "lib/campaignPlanStore.js": "plan de campagne", "lib/campaign.js": "campagne", "lib/repurpose.js": "seconde vie", "lib/mcp.js": "assistant", "lib/directPosts.js": "publication directe" };
  for (const [f, o] of Object.entries(sites)) {
    const s = src(f);
    assert.match(s, /recordPostCreated\(/, f);
    assert.ok(s.includes(o), `${f} : origine « ${o} »`);
  }
  assert.match(src("app/api/drafts/direct/route.js"), /sessionActorId/);
});

test("tranche 6 : modification et validation demandée, jamais le texte dans le journal", () => {
  const a = src("lib/auditPost.js");
  assert.match(a, /EDIT_WINDOW_MS = 30 \* 60 \* 1000/);
  assert.match(a, /createdAt: \{ gte: new Date\(now - EDIT_WINDOW_MS\)/);
  const edited = a.slice(a.indexOf("export async function recordPostEdited"), a.indexOf("// Post passé"));
  assert.doesNotMatch(edited, /meta: \{[^}]*\btext\b/);
  const d = src("app/api/drafts/[id]/route.js");
  assert.match(d, /recordPostEdited\(userId, id/);
  assert.match(d, /textBefore\.text !== text/);
  assert.match(d, /recordReviewRequested\(userId, id/);
  const g = src("app/api/agency/posts/[id]/route.js");
  assert.match(g, /recordPostEdited\(draft\.userId, id, \{ actorId: auth\.userId \}\)/);
  assert.match(g, /recordReviewRequested\(draft\.userId, id/);
});

test("tranche 6 : une action automatique n'a pas d'auteur", () => {
  // Le pilote automatique éditorial est gelé : il n'est pas modifié, ses brouillons sont tracés après son passage
  assert.doesNotMatch(src("lib/editorial/autopilot.js"), /auditPost/);
  assert.match(src("lib/scheduler.js"), /recordAutopilotDrafts\(autopilotStart\)/);
  assert.match(src("lib/auditPost.js"), /origine: "pilote automatique"/);
  assert.match(src("app/app/page.js"), /e\.meta\.origine !== "manuel"/);
});

// ---- Tranche 7 : vue « par personne » ----
import { peopleRows, peopleCsv, PEOPLE_COLUMNS } from "../lib/auditKinds.js";

test("tranche 7 : compteurs par personne, ligne « automatique » en dernier", () => {
  const rows = peopleRows([
    { actorEmail: "alice@x.fr", kind: "post_validated", count: 6, last: "2026-01-05T10:00:00Z" },
    { actorEmail: "camille@x.fr", kind: "post_created", count: 4, last: "2026-01-04T10:00:00Z" },
    { actorEmail: "camille@x.fr", kind: "post_edited", count: 3, last: "2026-01-06T09:00:00Z" },
    { actorEmail: "camille@x.fr", kind: "role_changed", count: 1, last: "2026-01-02T09:00:00Z" },
    { actorEmail: null, kind: "post_published", count: 12, last: "2026-01-06T12:00:00Z" },
  ]);
  assert.deepEqual(rows.map((r) => r.label), ["camille@x.fr", "alice@x.fr", "automatique"]);
  const c = rows[0];
  assert.equal(c.created, 4);
  assert.equal(c.edited, 3);
  assert.equal(c.total, 8); // y compris l'événement sans colonne dédiée
  assert.equal(c.last, "2026-01-06T09:00:00Z");
  assert.equal(rows[1].validated, 6);
  assert.equal(rows[2].actor, null);
  assert.equal(rows[2].published, 12);
  assert.deepEqual(peopleRows([]), []);
  assert.deepEqual(peopleRows(undefined), []);
});

test("tranche 7 : export CSV par personne protégé comme le journal", () => {
  const csv = peopleCsv(peopleRows([{ actorEmail: "=evil@x.fr", kind: "login", count: 2, last: "2026-01-01T00:00:00Z" }]));
  assert.ok(csv.startsWith("\uFEFFPersonne;"));
  assert.match(csv, /"'=evil@x\.fr";0;0;0;0;0;2;2;2026-01-01T00:00:00\.000Z/);
  assert.equal(PEOPLE_COLUMNS.length, 6);
});

test("tranche 7 : route réservée à audit.read, regroupement en base, export tracé", () => {
  const r = src("app/api/agency/audit/route.js");
  assert.match(r, /can\(auth\.role, "audit\.read"\)/);
  assert.ok(r.indexOf('"people"') > r.indexOf('can(auth.role'));
  assert.match(r, /auditByPerson\(auth\.agencyId, filters\)/);
  assert.match(r, /vue: "par personne"/);
  assert.match(src("lib/audit.js"), /auditEvent\.groupBy\(\{ by: \["actorEmail", "kind"\], where: auditWhere\(agencyId, filters\)/);
  assert.match(src("app/app/page.js"), /data-testid="audit-people"/);
});
