#!/usr/bin/env node
// Isolation des CONTEXTES IA (phase 2, chantier B) : ce qu'un espace envoie réellement au modèle ne doit contenir aucune donnée d'un autre espace.
// À lancer sur un BANC dont le serveur tourne avec un faux fournisseur d'IA qui consigne chaque requête dans /tmp/bench/prompts.log (stub3.js).
//   DATABASE_URL=… node scripts/isolation-prompts-bench.mjs [--base http://127.0.0.1:3100] [--log /tmp/bench/prompts.log]
import fs from "node:fs";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const BASE = arg("--base", "http://127.0.0.1:3100"), LOG = arg("--log", "/tmp/bench/prompts.log");
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL || "")) { console.error("Refus : base locale jetable uniquement."); process.exit(2); }
const prisma = new PrismaClient();
const TAG = `isp${Date.now().toString(36)}`, PASSWORD = "Isolation-test-2026", hash = await bcrypt.hash(PASSWORD, 4);
const mkUser = (key, extra = {}) => prisma.user.create({ data: { email: `${TAG}-${key}@example.test`.toLowerCase(), password: hash, plan: "agence", trialEndsAt: new Date(Date.now() + 14 * 86400000), headline: `Titre ${key}`, companyName: `Societe ${TAG}-${key}`, businessDescription: `Activite ${TAG}-${key}`, targetAudience: `Cible ${TAG}-${key}`, editorialLine: `Ligne ${TAG}-${key}`, commGoals: "notoriété", ...extra } });
const agencyA = await prisma.agency.create({ data: { name: `Agence A ${TAG}` } }), agencyB = await prisma.agency.create({ data: { name: `Agence B ${TAG}` } });
const U = { S1: await mkUser("S1"), S2: await mkUser("S2"), OA: await mkUser("OA"), A1: null, A2: null, OB: await mkUser("OB"), B1: null };
U.A1 = await mkUser("A1", { agencyId: agencyA.id }); U.A2 = await mkUser("A2", { agencyId: agencyA.id }); U.B1 = await mkUser("B1", { agencyId: agencyB.id });
await prisma.agencyMember.create({ data: { agencyId: agencyA.id, userId: U.OA.id, role: "owner" } });
await prisma.agencyMember.create({ data: { agencyId: agencyB.id, userId: U.OB.id, role: "owner" } });
const SPACES = ["S1", "S2", "OA", "A1", "A2", "OB", "B1"];
const mk = (s) => `MARQUEUR-${TAG}-${s}`;
// Mémoire éditoriale et contextes de chaque espace : tous portent le mot « zorglub » pour que la sélection par proximité les retienne
for (const s of SPACES) {
  const u = U[s].id;
  await prisma.knowledgeSource.create({ data: { userId: u, kind: "text", title: `zorglub ${mk(s)}`, text: `zorglub ${mk(s)} contenu de la source`, summary: `zorglub ${mk(s)}`, facts: JSON.stringify([`zorglub ${mk(s)}`]) } }).catch(async () => prisma.knowledgeSource.create({ data: { userId: u, kind: "text", title: `zorglub ${mk(s)}`, text: `zorglub ${mk(s)} contenu de la source` } }));
  await prisma.postRemark.create({ data: { userId: u, text: `zorglub ${mk(s)}` } });
  await prisma.languageElement.create({ data: { userId: u, kind: "tournure", text: `zorglub ${mk(s)}` } });
  await prisma.context.create({ data: { userId: u, name: `Contexte ${mk(s)}`, businessDescription: `zorglub ${mk(s)}` } });
  await prisma.draft.create({ data: { userId: u, type: "simple", theme: `zorglub ${mk(s)}`, expertise: "e", tone: "t", maxChars: 1300, text: `zorglub texte publié ${mk(s)}`, status: "publié" } });
  await prisma.editorialPillar.create({ data: { userId: u, name: `Pilier ${mk(s)}` } });
  await prisma.competitor.create({ data: { userId: u, name: `Concurrent ${mk(s)}` } });
}
const login = async (key) => { const r = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: `${TAG}-${key}@example.test`.toLowerCase(), password: PASSWORD }) }); if (!r.ok) throw new Error(`connexion ${key} ${r.status}`); return (r.headers.get("set-cookie") || "").split(";")[0]; };
const imp = async (cookie, clientId) => { const r = await fetch(`${BASE}/api/agency/impersonate`, { method: "POST", headers: { "content-type": "application/json", cookie }, body: JSON.stringify({ clientId }) }); return (r.headers.get("set-cookie") || "").split(";")[0]; };
const ck = {}; for (const k of ["S1", "S2", "OA", "OB", "A1", "B1"]) ck[k] = await login(k);
const actors = [
  { name: "S1 (seul)", cookie: ck.S1, own: "S1" }, { name: "A1 (client, direct)", cookie: ck.A1, own: "A1" }, { name: "B1 (client agence B)", cookie: ck.B1, own: "B1" },
  { name: "OA comme client A1", cookie: await imp(ck.OA, U.A1.id), own: "A1" }, { name: "OA comme client A2", cookie: await imp(ck.OA, U.A2.id), own: "A2" },
  { name: "OA (espace personnel)", cookie: ck.OA, own: "OA" }, { name: "OB comme client B1", cookie: await imp(ck.OB, U.B1.id), own: "B1" },
];
const post = (cookie, path, body) => fetch(`${BASE}${path}`, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify(body) }).then(async (r) => r.status);
const get = (cookie, path) => fetch(`${BASE}${path}`, { headers: { cookie } }).then((r) => r.status);
const CALLS = [
  ["génération d'un post", (c) => post(c, "/api/generate", { theme: "zorglub", expertise: "expert en zorglub", type: "simple", tone: "Professionnel", maxChars: 1300 })],
  ["génération avec variantes", (c) => post(c, "/api/generate", { theme: "zorglub", expertise: "expert", type: "simple", tone: "Professionnel", maxChars: 1300, mode: "variants", count: 2 })],
  ["questions de campagne", (c) => post(c, "/api/campaign/questions", { theme: "zorglub", objective: "notoriété" })],
  ["recommandations du copilote", (c) => get(c, "/api/editorial/recommendations?force=1")],
  ["suggestion de sources", (c) => post(c, "/api/sources/suggest", { topic: "zorglub" })],
];
const results = [];
for (const a of actors) for (const [label, fn] of CALLS) {
  fs.writeFileSync(LOG, "");
  const status = await fn(a.cookie);
  await new Promise((r) => setTimeout(r, 400));
  const sent = fs.existsSync(LOG) ? fs.readFileSync(LOG, "utf8") : "";
  const foreign = SPACES.filter((s) => s !== a.own && sent.includes(mk(s)));
  const own = sent.includes(mk(a.own));
  results.push({ acteur: a.name, appel: label, statut: status, requetesIA: (sent.match(/<<<REQ/g) || []).length, donneesPropresPresentes: own, donneesEtrangeres: foreign, verdict: foreign.length ? "FUITE" : "isolé" });
}
const fuites = results.filter((r) => r.verdict === "FUITE");
const sansIA = results.filter((r) => r.requetesIA === 0);
console.log(JSON.stringify({ tag: TAG, appels: results.length, fuites: fuites.length, appelsSansRequeteIA: sansIA.length, appelsAvecDonneesPropres: results.filter((r) => r.donneesPropresPresentes).length }, null, 2));
for (const f of fuites) console.log(" FUITE :", JSON.stringify(f));
for (const r of sansIA) console.log(" (aucune requête IA émise) :", r.acteur, "—", r.appel, `[${r.statut}]`);
if (arg("--out", "")) fs.writeFileSync(arg("--out", ""), JSON.stringify(results, null, 1));
await prisma.user.deleteMany({ where: { email: { startsWith: TAG } } });
await prisma.agency.deleteMany({ where: { id: { in: [agencyA.id, agencyB.id] } } });
await prisma.$disconnect();
process.exit(fuites.length ? 1 : 0);
