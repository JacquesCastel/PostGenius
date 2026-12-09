// Remarques et profil de rédaction (lot 2) : suspension, restauration, migration, câblage. Base simulée en mémoire.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { loadModule } from "./_harness.mjs";
import { planReconcile, classifyRemark, applyPatch, withWritingProfile, asMaster, enforceOnClient, linkedTo, validateWritingProfile } from "../lib/writingProfile/index.js";

const WP = (o = {}) => validateWritingProfile({ emoji: { policy: "none" }, persona: { voice: "je" }, ...o }).profile;

test("plan pur : suspend conflit et redondance, signale la migration, laisse le neutre", () => {
  const remarks = [
    { id: "1", text: "Ajoute des emojis", createdAt: new Date(1) }, { id: "2", text: "Pas d'emojis", createdAt: new Date(2) },
    { id: "3", text: "Tutoie le lecteur", createdAt: new Date(3) }, { id: "4", text: "Parle de mes clients", createdAt: new Date(4) },
  ];
  const p = planReconcile({ remarks, profile: WP(), max: 10 });
  assert.deepEqual(p.toSuspend.map((r) => [r.id, r.decision]), [["1", "conflict"], ["2", "redundant"]]);
  assert.deepEqual(p.migratable.map((m) => [m.id, m.path]), [["3", "persona.address"]]);
  assert.deepEqual(p.toRestore, []);
});

test("plan pur : restauration dans l'ordre d'origine, plafonnée par la limite de remarques actives", () => {
  const suspended = [{ id: "a", text: "Ajoute des emojis", originalCreatedAt: new Date(2) }, { id: "b", text: "Ajoute quelques emojis", originalCreatedAt: new Date(1) }];
  const mod = WP({ emoji: { policy: "moderate" } });
  assert.deepEqual(planReconcile({ suspended: [{ id: "x", text: "Pas d'emojis", originalCreatedAt: new Date(1) }], profile: mod }).toRestore, [], "toujours en conflit");
  const free = [{ id: "a", text: "Parle de mes clients", originalCreatedAt: new Date(2) }, { id: "b", text: "Ouvre par une anecdote", originalCreatedAt: new Date(1) }];
  assert.deepEqual(planReconcile({ suspended: free, profile: WP() }).toRestore, ["b", "a"]);
  assert.deepEqual(planReconcile({ suspended: free, remarks: Array.from({ length: 9 }, (_, i) => ({ id: `r${i}`, text: `Remarque ${i}`, createdAt: new Date(i) })), profile: WP(), max: 10 }).toRestore, ["b"], "une seule place libre");
  assert.deepEqual(planReconcile({ suspended: free, profile: null }).toRestore, ["b", "a"], "plus de profil : tout revient");
});

function fakeDb({ user = {}, remarks = [], suspended = [] } = {}) {
  let n = 0;
  const db = { user: { writingProfile: null, styleNotes: null, agencyId: null, ...user }, remarks: [...remarks], suspended: [...suspended], agency: null };
  const by = (list, w) => list.filter((x) => Object.entries(w ?? {}).every(([k, v]) => x[k] === v));
  const table = (list) => ({
    findMany: async ({ where } = {}) => by(db[list], where).map((x) => ({ ...x })),
    findFirst: async ({ where }) => by(db[list], where)[0] ?? null,
    create: async ({ data }) => { const row = { id: `n${++n}`, createdAt: new Date(), ...data }; db[list].push(row); return row; },
    delete: async ({ where }) => { db[list] = db[list].filter((x) => x.id !== where.id); },
    deleteMany: async ({ where }) => { const b = db[list].length; db[list] = db[list].filter((x) => !by([x], where).length); return { count: b - db[list].length }; },
  });
  return {
    db,
    prisma: {
      postRemark: table("remarks"), postRemarkSuspended: table("suspended"),
      user: { findUnique: async () => ({ ...db.user }), update: async ({ data }) => { Object.assign(db.user, data); return db.user; } },
      agency: { findUnique: async () => db.agency },
      $transaction: async (ops) => Promise.all(ops),
    },
  };
}
const load = (prisma) => loadModule("lib/remarkRules.js", { prisma, stubs: { MAX_REMARKS: 10, planReconcile, classifyRemark, applyPatch, withWritingProfile, asMaster, enforceOnClient, linkedTo } });
const R = (id, text, t = 1) => ({ id, userId: "u", text, createdAt: new Date(t) });

test("réconciliation : la remarque en conflit sort du prompt (PostRemark) et reste visible, restaurable, sans doublon", async () => {
  const { db, prisma } = fakeDb({ user: { writingProfile: WP({ persona: { voice: "je", address: "vous" } }) }, remarks: [R("1", "Tutoie le lecteur"), R("2", "Parle de mes clients")] });
  const m = await load(prisma);
  const a = await m.reconcileRemarks("u");
  assert.deepEqual(db.remarks.map((r) => r.text), ["Parle de mes clients"], "le moteur ne voit plus la remarque en conflit");
  assert.equal(db.suspended.length, 1); assert.match(db.suspended[0].reason, /Remplacée par votre réglage Niveau 1 · Tutoiement/);
  assert.equal(a.suspended.length, 1);
  await m.reconcileRemarks("u"); // idempotent
  assert.equal(db.suspended.length, 1); assert.equal(db.remarks.length, 1);
  // le réglage change : la remarque revient avec sa date d'origine
  db.user.writingProfile = WP();
  const b = await m.reconcileRemarks("u");
  assert.deepEqual(b.suspended, []); assert.equal(db.suspended.length, 0);
  assert.ok(db.remarks.some((r) => r.text === "Tutoie le lecteur"), "restaurée");
  assert.deepEqual((await m.remarkStatus("u")).migratable.map((x) => x.path), ["persona.address"], "et proposée en migration à la lecture suivante");
});

test("réconciliation : un texte déjà suspendu ne crée pas de doublon ; sans profil, rien n'est suspendu et tout revient", async () => {
  const { db, prisma } = fakeDb({ user: { writingProfile: WP() }, remarks: [R("1", "Ajoute des emojis")], suspended: [{ id: "s", userId: "u", text: "ajoute des emojis", decision: "conflict", path: "emoji", reason: "x", originalCreatedAt: new Date(0) }] });
  const m = await load(prisma);
  await m.reconcileRemarks("u");
  assert.equal(db.suspended.length, 1); assert.equal(db.remarks.length, 0);
  db.user.writingProfile = null;
  await m.reconcileRemarks("u");
  assert.equal(db.suspended.length, 0); assert.equal(db.remarks.length, 1);
});

test("migration : la remarque devient un réglage (profil recompilé), la remarque est retirée ; garde-fous", async () => {
  const { db, prisma } = fakeDb({ user: { writingProfile: WP() }, remarks: [R("1", "Tutoie le lecteur"), R("2", "Parle de mes clients")] });
  const m = await load(prisma);
  const r = await m.migrateRemark("u", "1");
  assert.ok(r.ok); assert.equal(db.user.writingProfile.persona.address, "tu");
  assert.match(db.user.styleNotes, /Tutoie le lecteur \(« tu »/);
  assert.deepEqual(db.remarks.map((x) => x.id), ["2"]);
  assert.equal((await m.migrateRemark("u", "2")).code, "not_migratable");
  assert.equal((await m.migrateRemark("u", "zzz")).status, 404);
  const none = fakeDb({ remarks: [R("1", "Tutoie le lecteur")] });
  assert.equal((await (await load(none.prisma)).migrateRemark("u", "1")).code, "no_profile");
});

test("migration : un champ imposé par l'agence est refusé", async () => {
  const master = { version: 2, profile: { persona: { voice: "je", address: "vous" } }, locks: { "persona.address": "locked" } };
  const linked = { ...WP(), inheritance: { templateId: "ag", templateVersion: 2, locks: master.locks, overrides: [] } };
  const { db, prisma } = fakeDb({ user: { writingProfile: linked, agencyId: "ag" }, remarks: [R("1", "Tutoie le lecteur")] });
  db.agency = { writingMaster: master };
  const r = await (await load(prisma)).migrateRemark("u", "1");
  assert.equal(r.code, "locked_by_agency");
  assert.equal(db.remarks.length, 1, "remarque intacte");
});

test("câblage : profil, ajout de remarque, suggestion acceptée, propagation, création de client ; GET en lecture seule ; moteur et lib/remarks.js gelés", () => {
  const r = (f) => fs.readFileSync(f, "utf8");
  assert.match(r("app/api/profile/route.js"), /reconcileRemarks\(userId, \{ profile: profile\.writingProfile/);
  assert.match(r("app/api/remarks/route.js"), /code: "suspended"/);
  assert.match(r("lib/remarkSuggestions.js"), /reconcileRemarks\(userId\)/);
  assert.match(r("app/api/agency/writing-master/propagate/route.js"), /reconcileRemarks\(item\.id/);
  assert.match(r("app/api/agency/clients/route.js"), /reconcileRemarks\(client\.id/);
  assert.ok(!/reconcileRemarks\(/.test(r("app/api/remarks/route.js").split("export async function GET")[1].split("export async function POST")[0]), "GET sans écriture");
  assert.match(r("prisma/schema.prisma"), /model PostRemarkSuspended/);
});
