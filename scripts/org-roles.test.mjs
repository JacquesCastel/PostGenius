import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { ROLES, can, canAssign, canRemove, isReadOnlyRole, normalizeRole, roleLabel } from "../lib/orgRoles.js";
import { sessionClaims } from "../lib/accountSecurity.js";

const lire = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("rôles : l'ancien « member » est un éditeur, un rôle inconnu n'a aucun droit", () => {
  assert.equal(normalizeRole("member"), "editor");
  assert.equal(normalizeRole("n_importe_quoi"), null);
  assert.equal(normalizeRole("toString"), null);
  assert.equal(can("n_importe_quoi", "posts.read"), false);
  assert.equal(can(undefined, "posts.write"), false);
  assert.equal(roleLabel("member"), "Éditeur");
  assert.equal(roleLabel("zzz"), "Rôle inconnu");
});

test("rôles : droits de chaque rôle", () => {
  for (const r of ["owner", "admin", "editor", "member"]) assert.ok(can(r, "posts.write"), r);
  for (const r of ["validator", "reader"]) assert.ok(!can(r, "posts.write") && can(r, "posts.read"), r);
  assert.ok(can("owner", "billing.manage") && !can("admin", "billing.manage") && !can("editor", "billing.manage"));
  assert.ok(can("admin", "members.manage") && can("admin", "audit.read"));
  assert.ok(!can("editor", "members.manage") && !can("member", "audit.read") && !can("reader", "audit.read"));
  assert.deepEqual(Object.keys(ROLES), ["owner", "admin", "editor", "validator", "reader"]);
});

test("rôles : lecture seule pour lecteur et validateur seulement (ceux de toute agence existante gardent leur accès)", () => {
  assert.equal(isReadOnlyRole("reader"), true);
  assert.equal(isReadOnlyRole("validator"), true);
  for (const r of ["owner", "admin", "editor", "member"]) assert.equal(isReadOnlyRole(r), false, r);
  assert.equal(isReadOnlyRole("zzz"), false); // jamais de blocage sur une valeur inconnue
  assert.equal(isReadOnlyRole(null), false);
});

test("rôles : qui peut attribuer ou retirer quoi", () => {
  assert.ok(canAssign("owner", "member", "admin") && canAssign("owner", "reader", "editor"));
  assert.ok(!canAssign("owner", "owner", "editor"), "le propriétaire n'est pas modifiable");
  assert.ok(!canAssign("owner", "editor", "owner"), "personne ne devient propriétaire par ce moyen");
  assert.ok(canAssign("admin", "editor", "reader"));
  assert.ok(!canAssign("admin", "editor", "admin"), "un administrateur ne crée pas d'administrateur");
  assert.ok(!canAssign("admin", "admin", "reader"), "un administrateur ne rétrograde pas un administrateur");
  assert.ok(!canAssign("admin", "owner", "reader"));
  for (const r of ["editor", "member", "validator", "reader"]) assert.ok(!canAssign(r, "reader", "editor"), r);
  assert.ok(canRemove("owner", "admin") && canRemove("owner", "member"));
  assert.ok(canRemove("admin", "editor") && !canRemove("admin", "admin") && !canRemove("admin", "owner"));
  assert.ok(!canRemove("member", "reader") && !canRemove("editor", "reader"));
});

test("jeton de session : la revendication lecture seule suit le rôle", () => {
  assert.equal(sessionClaims({ orgReadOnly: true }).readOnly, true);
  assert.equal(sessionClaims({}).readOnly, false);
  assert.equal(sessionClaims(null).readOnly, false);
});

test("lecture seule appliquée pour toutes les routes d'un coup, avec les sorties nécessaires", () => {
  const mw = lire("middleware.js");
  assert.match(mw, /session\?\.readOnly[\s\S]*role_read_only[\s\S]*403/);
  assert.match(mw, /READONLY_ALLOWED = \/\^\\\/api\\\/\(agency\\\/impersonate\|auth\\\/logout\|agency\\\/posts\\\/\[\^\/\]\+\\\/review\)\$\//);
  assert.match(lire("lib/sessionToken.js"), /payload\.ro = 1/);
  assert.match(lire("lib/sessionToken.js"), /readOnly: payload\.ro === 1/);
  // Tous les endroits qui émettent un jeton de connexion reprennent le rôle
  for (const f of ["app/api/auth/login/route.js", "app/api/auth/me/route.js", "app/api/auth/verify-email/route.js"]) assert.match(lire(f), /sessionClaimsFor\(user\.id\)/, f);
  assert.match(lire("lib/sessionRevocation.js"), /orgReadOnly: isReadOnlyRole/);
});

test("équipe : routes gardées par les droits, jamais par un rôle écrit en dur", () => {
  for (const f of ["app/api/agency/team/route.js", "app/api/agency/team/invites/[id]/route.js", "app/api/agency/audit/route.js"]) {
    assert.doesNotMatch(lire(f), /auth\.role !== "owner"/, f);
    assert.match(lire(f), /can\(auth\.role/, f);
  }
  const m = lire("app/api/agency/team/members/[id]/route.js");
  assert.match(m, /canRemove\(auth\.role, member\.role\)/);
  assert.match(m, /export async function PATCH/);
  assert.match(m, /canAssign\(auth\.role, member\.role, role\)/);
  assert.match(m, /sessionVersion: \{ increment: 1 \}/);
  assert.match(m, /kind: "role_changed"/);
  assert.match(m, /Vous ne pouvez pas changer votre propre rôle/);
});
