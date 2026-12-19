import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { AUDIT_KINDS, AUDIT_RETENTION_MONTHS, auditLabel, auditRecord, auditView, isAuditKind } from "../lib/auditKinds.js";

const lire = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("audit : seuls les types connus sont acceptés, chacun a un libellé", () => {
  assert.equal(auditRecord({ agencyId: "a1", kind: "n_importe_quoi" }), null);
  assert.equal(auditRecord({ kind: "login" }), null); // sans organisation : rien
  for (const k of Object.keys(AUDIT_KINDS)) assert.ok(isAuditKind(k) && auditLabel(k).length > 2);
  assert.equal(isAuditKind("toString"), false);
  assert.equal(auditLabel("inconnu"), "inconnu");
});

test("audit : l'enregistrement borne les textes et normalise l'adresse", () => {
  const r = auditRecord({ agencyId: "a1", actorId: "u1", actorEmail: "Alice@Exemple.FR", kind: "member_added", targetType: "member", targetId: "x".repeat(500), meta: { role: "member" } });
  assert.equal(r.actorEmail, "alice@exemple.fr");
  assert.equal(r.targetId.length, 200);
  assert.deepEqual(r.meta, { role: "member" });
  const gros = auditRecord({ agencyId: "a1", kind: "login", meta: { t: "y".repeat(5000) } });
  assert.deepEqual(gros.meta, { tronque: true });
  const vide = auditRecord({ agencyId: "a1", kind: "login" });
  assert.equal(vide.actorId, null);
  assert.equal(vide.meta, null);
});

test("audit : la vue d'un événement", () => {
  const v = auditView({ id: "e1", createdAt: new Date("2026-12-19T10:00:00Z"), kind: "member_removed", actorEmail: "a@b.fr", targetType: "member", targetId: "u2", meta: { email: "c@d.fr" } });
  assert.equal(v.label, "Membre retiré");
  assert.deepEqual(v.target, { type: "member", id: "u2" });
  assert.equal(auditView({ id: "e2", createdAt: new Date(), kind: "login" }).target, null);
});

test("audit : conservation d'au moins 12 mois, aucune purge automatique", () => {
  assert.ok(AUDIT_RETENTION_MONTHS >= 12);
  assert.doesNotMatch(lire("lib/audit.js"), /deleteMany/);
  assert.doesNotMatch(lire("lib/activity.js"), /auditEvent/);
});

test("audit : le schéma est additif et les routes écrivent sans jamais bloquer", () => {
  const schema = lire("prisma/schema.prisma");
  assert.match(schema, /model AuditEvent \{[\s\S]*@@index\(\[agencyId, createdAt\]\)/);
  assert.match(schema, /auditEvents\s+AuditEvent\[\]/);
  assert.match(lire("lib/audit.js"), /catch \(e\)[\s\S]*console\.error\("\[audit\]"/);
  for (const [f, k] of [["app/api/auth/login/route.js", "login"], ["app/api/auth/register/route.js", "member_added"], ["app/api/agency/team/members/[id]/route.js", "member_removed"], ["app/api/agency/team/route.js", "invite_sent"], ["app/api/agency/team/invites/[id]/route.js", "invite_revoked"], ["app/api/agency/team/invites/[id]/route.js", "invite_resent"]]) {
    assert.match(lire(f), new RegExp(`void recordAudit(ForUser)?\\([^\\n]*kind: "${k}"`), `${f} : ${k}`);
  }
});

test("audit : la lecture est réservée aux droits « audit.read » (propriétaire, administrateur)", () => {
  const r = lire("app/api/agency/audit/route.js");
  assert.match(r, /requireAgency/);
  assert.match(r, /!can\(auth\.role, "audit\.read"\)[\s\S]*403/);
});
