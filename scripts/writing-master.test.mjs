// Profil maître d'agence : validation, héritage à la création, verrous, propagation, câblage des routes. Lancer : node --test scripts/writing-master.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { normalizeMaster, asMaster, deriveClientProfile, enforceOnClient, canUnlink, planPropagation, linkedTo, validateWritingProfile } from "../lib/writingProfile/index.js";

const raw = {
  profile: { tone: { warmth: 1 }, emoji: { policy: "none" }, hashtags: { mode: "closedList", list: ["#Acme"], max: 2 }, closing: { style: "conclusiveStatement" }, freeNotes: "à ignorer", inheritance: { templateId: "x" } },
  locks: { emoji: "locked", hashtags: "locked", tone: "suggested", closing: "free" },
};
const stored = (n) => ({ version: 3, ...n.master });
const M = () => asMaster("ag1", stored(normalizeMaster(raw)));

test("maître : validé, notes libres et lien retirés, verrous « free » omis ; refus d'un verrou inconnu", () => {
  const n = normalizeMaster(raw);
  assert.ok(n.ok, n.errors?.join());
  assert.equal(n.master.profile.freeNotes, undefined); assert.equal(n.master.profile.inheritance, undefined);
  assert.deepEqual(n.master.locks, { emoji: "locked", hashtags: "locked", tone: "suggested" });
  assert.equal(normalizeMaster({ profile: {}, locks: { couleur: "locked" } }).ok, false);
  assert.equal(normalizeMaster({ profile: {}, locks: { emoji: "obligatoire" } }).ok, false);
  assert.equal(normalizeMaster({ profile: { couleur: 1 } }).ok, false);
  assert.equal(normalizeMaster("x").ok, false);
});

test("nouveau client : copie du maître avec lien, verrous et version ; aucune note libre copiée", () => {
  const c = deriveClientProfile(M());
  assert.equal(c.inheritance.templateId, "ag1"); assert.equal(c.inheritance.templateVersion, 3);
  assert.equal(c.hashtags.list[0], "#Acme"); assert.equal(c.freeNotes, undefined);
  assert.ok(linkedTo("ag1", c)); assert.ok(!linkedTo("ag2", c));
});

test("client lié : un champ verrouillé ne se modifie pas, le lien du corps de requête est ignoré", () => {
  const m = M(), current = deriveClientProfile(m);
  const bad = enforceOnClient(m, current, { ...current, emoji: { policy: "moderate", maxPerPost: 2 } });
  assert.equal(bad.ok, false); assert.deepEqual(bad.locked, ["emoji"]);
  const escape = enforceOnClient(m, current, { ...current, emoji: { policy: "moderate" }, inheritance: undefined });
  assert.equal(escape.ok, false, "retirer le lien ne contourne pas le verrou");
  const ok = enforceOnClient(m, current, { ...current, tone: { warmth: 4 }, closing: { style: "reflectiveQuestion" } });
  assert.ok(ok.ok); assert.equal(ok.profile.tone.warmth, 4);
  assert.deepEqual(ok.profile.inheritance.overrides.sort(), ["tone"]);
  assert.equal(ok.profile.inheritance.templateId, "ag1");
});

test("retrait du profil : refusé tant qu'un champ est imposé", () => {
  assert.equal(canUnlink(M()), false);
  assert.equal(canUnlink(asMaster("a", { version: 1, profile: {}, locks: { tone: "suggested" } })), true);
});

test("propagation : verrouillés suivent, suggérés surchargés conservés, non liés ignorés sauf adoption", () => {
  const m1 = M(), linked = enforceOnClient(m1, deriveClientProfile(m1), { ...deriveClientProfile(m1), tone: { warmth: 4 } }).profile;
  const pure = deriveClientProfile(m1);
  const n2 = normalizeMaster({ profile: { ...raw.profile, tone: { warmth: 0 }, hashtags: { mode: "closedList", list: ["#Acme", "#B2B"], max: 2 } }, locks: raw.locks });
  const m2 = asMaster("ag1", { version: 4, ...n2.master });
  const clients = [{ id: "a", name: "A", writingProfile: linked }, { id: "b", name: "B", writingProfile: pure }, { id: "c", name: "C", writingProfile: null }, { id: "d", name: "D", writingProfile: { tone: { warmth: 2 } } }];
  const plan = planPropagation(m2, clients);
  assert.deepEqual(plan.map((p) => p.id), ["a", "b"], "non liés ignorés");
  const a = plan.find((p) => p.id === "a"), b = plan.find((p) => p.id === "b");
  assert.deepEqual(a.applied, ["hashtags"]); assert.deepEqual(a.kept, ["tone"]); assert.equal(a.profile.tone.warmth, 4);
  assert.deepEqual(b.applied.sort(), ["hashtags", "tone"]); assert.equal(b.profile.tone.warmth, 0);
  assert.equal(b.profile.inheritance.templateVersion, 4);
  const adopt = planPropagation(m2, clients, ["c", "d"]).filter((p) => p.kind === "adopt");
  assert.deepEqual(adopt.map((p) => p.id), ["c", "d"]);
  assert.ok(adopt.every((p) => validateWritingProfile(p.profile).ok));
});

test("routes : propriétaire seul pour écrire/propager, propagation à blanc par défaut, jamais bloquant à la création", () => {
  const w = fs.readFileSync("app/api/agency/writing-master/route.js", "utf8");
  assert.match(w, /auth\.role !== "owner"/);
  const p = fs.readFileSync("app/api/agency/writing-master/propagate/route.js", "utf8");
  assert.match(p, /auth\.role !== "owner"/); assert.match(p, /body\.dryRun !== false/); assert.match(p, /if \(!dryRun\)/);
  const c = fs.readFileSync("app/api/agency/clients/route.js", "utf8");
  assert.match(c, /Profil de rédaction maître non copié/);
  const pr = fs.readFileSync("app/api/profile/route.js", "utf8");
  assert.match(pr, /enforceOnClient/); assert.match(pr, /locked_by_agency/);
  assert.match(fs.readFileSync("prisma/schema.prisma", "utf8"), /writingMaster\s+Json\?/);
});

test("interface : verrous par section (maître), champs imposés désactivés (client), section Équipe de l'agence", () => {
  const panel = fs.readFileSync("components/app/WritingProfilePanel.js", "utf8");
  assert.match(panel, /mode === "master"/); assert.match(panel, /<fieldset disabled/);
  for (const path of ["tone", "persona", "emoji", "typography", "closing", "sourcing", "orthography", "hashtags", "bannedPhrases", "length"]) assert.ok(panel.includes(`G("${path}"`), path);
  const page = fs.readFileSync("app/app/page.js", "utf8");
  assert.match(page, /section === "team" && !ORG_PAGES_VOCAB && <AgencyWritingMaster/);
  const m = fs.readFileSync("components/app/AgencyWritingMaster.js", "utf8");
  assert.match(m, /dryRun/); assert.match(m, /Voir l'impact avant d'appliquer/);
});
