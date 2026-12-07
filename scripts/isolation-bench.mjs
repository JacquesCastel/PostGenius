#!/usr/bin/env node
// Tests d'isolation interclients (phase 2, chantier B) — à lancer sur un BANC (base jetable) avec l'application démarrée, JAMAIS en production.
//   DATABASE_URL=postgresql://… node scripts/isolation-bench.mjs [--base http://127.0.0.1:3100] [--out docs/phase2/B-resultats-isolation.json]
// Principe : deux utilisateurs seuls, deux agences (propriétaire, clients, collaborateur cloisonné). Chaque espace reçoit un jeu de ressources portant un
// marqueur unique. Chaque acteur attaque les ressources des autres espaces (lecture, modification, suppression, publication) par leur identifiant.
// Verdict par attaque : « bloquée » (401/403/404 sans fuite, ressource intacte) ou « FUITE » (marqueur dans la réponse, ressource modifiée ou supprimée).
// Témoin positif : le propriétaire lit sa propre ressource par la même route (sinon un 404 partout passerait pour de l'isolation).
import fs from "node:fs";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const BASE = arg("--base", "http://127.0.0.1:3100");
const OUT = arg("--out", "");
if (!process.env.DATABASE_URL || !/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL)) {
  console.error("Refus : DATABASE_URL doit pointer vers une base LOCALE jetable (banc d'essai).");
  process.exit(2);
}
const prisma = new PrismaClient();
const TAG = `iso${Date.now().toString(36)}`;
const PASSWORD = "Isolation-test-2026";
const hash = await bcrypt.hash(PASSWORD, 4);

// ── Espaces ────────────────────────────────────────────────────────────────
const mkUser = (key, extra = {}) => prisma.user.create({ data: { email: `${TAG}-${key}@example.test`.toLowerCase(), password: hash, name: `Nom ${key}`, plan: "agence", trialEndsAt: new Date(Date.now() + 14 * 86400000), ...extra } });
const agencyA = await prisma.agency.create({ data: { name: `Agence A ${TAG}` } });
const agencyB = await prisma.agency.create({ data: { name: `Agence B ${TAG}` } });
const U = {};
U.S1 = await mkUser("S1"); U.S2 = await mkUser("S2");
U.OA = await mkUser("OA"); U.CA = await mkUser("CA"); U.A1 = await mkUser("A1", { agencyId: agencyA.id }); U.A2 = await mkUser("A2", { agencyId: agencyA.id });
U.OB = await mkUser("OB"); U.B1 = await mkUser("B1", { agencyId: agencyB.id });
await prisma.agencyMember.create({ data: { agencyId: agencyA.id, userId: U.OA.id, role: "owner" } });
await prisma.agencyMember.create({ data: { agencyId: agencyA.id, userId: U.CA.id, role: "member" } });
await prisma.agencyMember.create({ data: { agencyId: agencyB.id, userId: U.OB.id, role: "owner" } });
await prisma.clientAccess.create({ data: { agencyId: agencyA.id, clientId: U.A1.id, memberId: U.CA.id } }); // le collaborateur n'a accès qu'à A1
const SPACES = ["S1", "S2", "A1", "A2", "B1"]; // espaces qui portent des données de test
const mk = (s) => `SECRET-${TAG}-${s}`;

// ── Ressources de chaque espace ───────────────────────────────────────────────
// field : champ portant le marqueur ; routes : [méthode, chemin, corps] — :id = ressource, :p = ressource parente
const BODY = { text: "HACKED", name: "HACKED", title: "HACKED", theme: "HACKED", status: "HACKED", note: "HACKED", topic: "HACKED" };
const R = {
  draft: { model: "draft", field: "text", seed: (u, s) => ({ userId: u, type: "simple", theme: "t", expertise: "e", tone: "t", maxChars: 1300, text: mk(s) }),
    routes: [["GET", "/api/drafts/:id"], ["PATCH", "/api/drafts/:id", BODY], ["DELETE", "/api/drafts/:id"], ["GET", "/api/drafts/:id/networks"], ["PUT", "/api/drafts/:id/networks", { posts: [{ network: "facebook", text: "HACKED" }] }], ["POST", "/api/drafts/:id/networks/publish", { network: "facebook" }], ["POST", "/api/drafts/:id/networks/publish", { network: "instagram" }], ["GET", "/api/agency/posts/:id"], ["PATCH", "/api/agency/posts/:id", { text: "HACKED" }], ["PATCH", "/api/agency/posts/:id", { status: "programmé", scheduledAt: "2026-12-30T10:00:00Z" }]] },
  campaign: { model: "campaign", field: "name", seed: (u, s) => ({ userId: u, name: mk(s), theme: "t" }),
    routes: [["GET", "/api/campaigns/:id"], ["PATCH", "/api/campaigns/:id", { status: "archivée", mood: "inspirant" }], ["DELETE", "/api/campaigns/:id"], ["GET", "/api/campaigns/:id/plan"], ["POST", "/api/campaigns/:id/plan", { action: "approveVoices", approved: true }], ["POST", "/api/campaigns/:id/plan", { action: "add", item: { title: "HACKED", angle: "HACKED" } }], ["POST", "/api/campaigns/:id/plan", { action: "shift", start: "2026-12-30" }], ["POST", "/api/campaigns/:id/plan", { action: "import" }]] },
  knowledge: { model: "knowledgeSource", field: "title", seed: (u, s) => ({ userId: u, kind: "text", title: mk(s), text: "contenu de test" }),
    routes: [["GET", "/api/knowledge/:id"], ["PATCH", "/api/knowledge/:id", BODY], ["DELETE", "/api/knowledge/:id"], ["POST", "/api/knowledge/:id/reanalyze", {}]] },
  context: { model: "context", field: "name", seed: (u, s) => ({ userId: u, name: mk(s) }),
    routes: [["GET", "/api/contexts/:id"], ["PATCH", "/api/contexts/:id", BODY], ["DELETE", "/api/contexts/:id"]] },
  moment: { model: "moment", field: "name", seed: (u, s) => ({ userId: u, name: mk(s) }),
    routes: [["GET", "/api/moments/:id"], ["PATCH", "/api/moments/:id", BODY], ["DELETE", "/api/moments/:id"]] },
  competitor: { model: "competitor", field: "name", seed: (u, s) => ({ userId: u, name: mk(s) }),
    routes: [["GET", "/api/competitors/:id"], ["PATCH", "/api/competitors/:id", BODY], ["DELETE", "/api/competitors/:id"], ["GET", "/api/competitors/:id/entries"], ["POST", "/api/competitors/:id/entries", { text: "HACKED", url: "https://x.test" }]] },
  lead: { model: "lead", field: "name", seed: (u, s) => ({ userId: u, name: mk(s), source: "manual" }),
    routes: [["GET", "/api/leads/:id"], ["PATCH", "/api/leads/:id", BODY], ["DELETE", "/api/leads/:id"], ["POST", "/api/leads/:id/approach", {}]] },
  media: { model: "mediaAsset", field: "fileName", seed: (u, s) => ({ userId: u, fileName: `${mk(s)}.png`, url: `/api/images/media/${mk(s)}.png` }),
    routes: [["GET", "/api/media/:id"], ["DELETE", "/api/media/:id"], ["POST", "/api/media/:id/transform", {}], ["POST", "/api/media/:id/remove-bg", {}]] },
  remark: { model: "postRemark", field: "text", seed: (u, s) => ({ userId: u, text: mk(s) }),
    routes: [["GET", "/api/remarks/:id"], ["PATCH", "/api/remarks/:id", BODY], ["DELETE", "/api/remarks/:id"]] },
  snippet: { model: "snippet", field: "text", seed: (u, s) => ({ userId: u, kind: "signature", text: mk(s) }),
    routes: [["GET", "/api/snippets/:id"], ["PATCH", "/api/snippets/:id", BODY], ["DELETE", "/api/snippets/:id"]] },
  event: { model: "event", field: "name", seed: (u, s) => ({ userId: u, name: mk(s), startDate: new Date(Date.now() + 86400000), endDate: new Date(Date.now() + 2 * 86400000) }),
    routes: [["GET", "/api/events/:id"], ["PATCH", "/api/events/:id", BODY], ["DELETE", "/api/events/:id"], ["POST", "/api/events/:id/generate", {}], ["POST", "/api/events/:id/linkedin", {}]] },
  apiKey: { model: "apiKey", field: "name", seed: (u, s) => ({ userId: u, name: mk(s), prefix: "vk_test", hash: `h-${TAG}-${s}-${Math.random()}` }),
    routes: [["DELETE", "/api/api-keys/:id"]] },
  element: { model: "languageElement", field: "text", seed: (u, s) => ({ userId: u, kind: "tournure", text: mk(s) }),
    routes: [["PATCH", "/api/datalake/language/elements/:id", BODY], ["DELETE", "/api/datalake/language/elements/:id"]] },
  proposal: { model: "languageProposal", field: "text", seed: (u, s) => ({ userId: u, kind: "tournure", text: mk(s) }),
    routes: [["PATCH", "/api/datalake/language/proposals/:id", BODY], ["DELETE", "/api/datalake/language/proposals/:id"]] },
  reco: { model: "editorialRecommendation", field: "topic", seed: (u, s) => ({ userId: u, topic: mk(s), angle: "a", rationale: "r" }),
    routes: [["PATCH", "/api/editorial/recommendations/:id", { status: "ignorée" }], ["POST", "/api/editorial/recommendations/:id/restore", {}]] },
  mediaJob: { model: "mediaJob", field: "fileName", seed: (u, s) => ({ userId: u, fileName: mk(s), sizeBytes: 10 }),
    routes: [["GET", "/api/repurpose/media/:id"], ["DELETE", "/api/repurpose/media/:id"], ["POST", "/api/repurpose/media/:id/start", {}]] },
};
// Listes : un acteur ne doit jamais voir le marqueur d'un autre espace
const LISTS = ["/api/drafts", "/api/campaigns", "/api/knowledge", "/api/contexts", "/api/moments", "/api/competitors", "/api/leads", "/api/media", "/api/remarks", "/api/snippets", "/api/events", "/api/api-keys", "/api/editorial/recommendations", "/api/datalake/language", "/api/notifications", "/api/profile", "/api/auth/me", "/api/agency/clients", "/api/agency/team"];

const SNAP = new Map(); // `${modèle}:${id}` → instantané des champs (hors updatedAt)
const snapOf = (row) => JSON.stringify(Object.fromEntries(Object.entries(row).filter(([k]) => k !== "updatedAt")));
// Création des ressources (Prisma) : ids[espace][ressource] = id
const ids = {};
for (const s of SPACES) {
  ids[s] = {};
  for (const [k, def] of Object.entries(R)) {
    const row = await prisma[def.model].create({ data: def.seed(U[s].id, s) });
    ids[s][k] = row.id; SNAP.set(`${def.model}:${row.id}`, snapOf(row));
  }
  ids[s].campaignPost = (await prisma.campaignPost.create({ data: { campaignId: ids[s].campaign, userId: U[s].id, ref: `r-${s}`, account: "perso" } })).id;
  ids[s].approvalToken = (await prisma.approvalLink.create({ data: { userId: U[s].id, token: `${TAG}${s}`.padEnd(48, "a") } })).token;
}
const CAMPAIGN_POST_ROUTES = [["GET", "/api/campaigns/:p/plan/:id"], ["PATCH", "/api/campaigns/:p/plan/:id", BODY], ["DELETE", "/api/campaigns/:p/plan/:id"], ["POST", "/api/campaigns/:p/plan/:id/generate", {}], ["POST", "/api/campaigns/:p/plan/:id/text", { text: "HACKED" }], ["POST", "/api/campaigns/:p/plan/:id/validate", {}]];

// ── Sessions ──────────────────────────────────────────────────────────────
async function login(key) {
  const r = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: `${TAG}-${key}@example.test`.toLowerCase(), password: PASSWORD }) });
  if (!r.ok) throw new Error(`connexion ${key} : ${r.status} ${await r.text()}`);
  return (r.headers.get("set-cookie") || "").split(";")[0];
}
async function impersonate(cookie, clientId) {
  const r = await fetch(`${BASE}/api/agency/impersonate`, { method: "POST", headers: { "content-type": "application/json", cookie }, body: JSON.stringify({ clientId }) });
  return r.ok ? (r.headers.get("set-cookie") || "").split(";")[0] : null;
}
const cookies = {};
for (const k of ["S1", "S2", "OA", "CA", "OB", "A1", "B1"]) cookies[k] = await login(k);
// acteurs : { nom, cookie, espace effectif (null si aucun espace de test), légitime : espaces auxquels il a droit }
const actors = [
  { name: "S1 (utilisateur seul)", cookie: cookies.S1, own: "S1" },
  { name: "S2 (utilisateur seul)", cookie: cookies.S2, own: "S2" },
  { name: "A1 (client d'agence, connecté directement)", cookie: cookies.A1, own: "A1" },
  { name: "B1 (client de l'agence B)", cookie: cookies.B1, own: "B1" },
  { name: "OA (propriétaire agence A, espace personnel)", cookie: cookies.OA, own: null },
  { name: "OB (propriétaire agence B, espace personnel)", cookie: cookies.OB, own: null },
  { name: "CA (collaborateur cloisonné de A, espace personnel)", cookie: cookies.CA, own: null },
];
const imp = {
  "OA→A1": await impersonate(cookies.OA, U.A1.id), "OA→A2": await impersonate(cookies.OA, U.A2.id),
  "OB→B1": await impersonate(cookies.OB, U.B1.id), "CA→A1": await impersonate(cookies.CA, U.A1.id),
};
const notAllowed = { "OA→A2 par CA": await impersonate(cookies.CA, U.A2.id), "OA→B1 par OA": await impersonate(cookies.OA, U.B1.id), "S1→A1": await impersonate(cookies.S1, U.A1.id), "B1→A1": await impersonate(cookies.B1, U.A1.id) };
// Acteurs « en mode client » (session d'impersonation) : espace effectif = le client
if (imp["OA→A1"]) actors.push({ name: "OA connecté comme client A1", cookie: imp["OA→A1"], own: "A1" });
if (imp["OA→A2"]) actors.push({ name: "OA connecté comme client A2", cookie: imp["OA→A2"], own: "A2" });
if (imp["OB→B1"]) actors.push({ name: "OB connecté comme client B1", cookie: imp["OB→B1"], own: "B1" });
if (imp["CA→A1"]) actors.push({ name: "CA connecté comme client A1", cookie: imp["CA→A1"], own: "A1" });

// ── Attaques ──────────────────────────────────────────────────────────────
const results = [];
const leaks = [];
const markers = SPACES.map(mk);
const call = async (cookie, method, path, body) => {
  const init = { method, headers: { cookie, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined, redirect: "manual" };
  try { const r = await fetch(`${BASE}${path}`, init); return { status: r.status, text: await r.text() }; } catch (e) { return { status: 0, text: String(e) }; }
};
const fill = (tpl, id, parent) => tpl.replace(":p", parent ?? "").replace(":id", id);

async function intact(def, id, space) {
  const row = await prisma[def.model].findUnique({ where: { id } });
  if (!row || !String(row[def.field]).includes(mk(space)) || row.userId !== U[space].id) return false;
  const before = SNAP.get(`${def.model}:${id}`);
  return !before || before === snapOf(row);
}
const restore = async (key, def, space) => { const rr = await prisma[def.model].create({ data: def.seed(U[space].id, space) }); ids[space][key] = rr.id; SNAP.set(`${def.model}:${rr.id}`, snapOf(rr)); if (key === "campaign") ids[space].campaignPost = (await prisma.campaignPost.create({ data: { campaignId: ids[space].campaign, userId: U[space].id, ref: `r-${space}-r`, account: "perso" } })).id; };

// Droits légitimes sur les routes propres aux agences (/api/agency/*) : le propriétaire d'une agence agit sur tous ses clients, un collaborateur
// cloisonné seulement sur les clients qui lui sont affectés. Ces appels sont des témoins positifs, pas des attaques.
const AGENCY_RIGHTS = { OA: ["A1", "A2"], OB: ["B1"], CA: ["A1"] };
const agencyRightsOf = (actor) => { const m = /^(OA|OB|CA)\b/.exec(actor.name); return m ? AGENCY_RIGHTS[m[1]] : []; };

async function attack(actor, key, def, space, [method, tpl, body], parentKey) {
  if (tpl.startsWith("/api/agency/") && agencyRightsOf(actor).includes(space)) return null;
  const id = ids[space][key], parent = parentKey ? ids[space].campaign : undefined;
  const path = fill(tpl, id, parent);
  const r = await call(actor.cookie, method, path, body);
  if (r.status === 405) return null; // méthode non exposée
  const leakedMarkers = markers.filter((m) => r.text.includes(m) && !(actor.own && m === mk(actor.own)));
  const blocked = [401, 403, 404].includes(r.status);
  let changed = false;
  if (method !== "GET") changed = !(await intact(def, id, space));
  const explicit = [400, 409].includes(r.status) && !changed && !leakedMarkers.length && method !== "GET"; // refus explicite, ressource intacte
  const verdict = leakedMarkers.length || changed ? "FUITE" : blocked ? "bloquée" : explicit ? "bloquée (refus 400/409, ressource intacte)" : r.status >= 500 ? "ERREUR 5xx" : "à examiner";
  const row = { acteur: actor.name, victime: space, ressource: key, requete: `${method} ${tpl}`, statut: r.status, verdict };
  results.push(row);
  if (verdict === "FUITE") { leaks.push({ ...row, marqueurs: leakedMarkers, modifiee: changed }); if (changed) await restore(key, def, space); }
  return row;
}

// Témoins positifs : le PROPRIÉTAIRE appelle chaque route (lecture ET écriture) sur une ressource témoin qui lui appartient, pour prouver que la route
// retrouve bien la ressource par son identifiant (sinon un 404 partout passerait pour de l'isolation). Une ressource témoin neuve par appel.
const controls = [];
const ownerS1 = actors.find((a) => a.own === "S1");
for (const [key, def] of Object.entries(R)) {
  for (const route of def.routes) {
    const row = await prisma[def.model].create({ data: def.seed(U.S1.id, "S1") });
    let parent;
    if (key === "campaign") parent = row.id;
    const r = await call(ownerS1.cookie, route[0], fill(route[1], row.id, parent), route[2]);
    if (r.status === 405) continue;
    controls.push({ ressource: key, requete: `${route[0]} ${route[1]}`, statut: r.status, atteignable: ![401, 403, 404].includes(r.status) });
  }
}
{
  const camp = await prisma.campaign.create({ data: { userId: U.S1.id, name: mk("S1"), theme: "t" } });
  for (const route of CAMPAIGN_POST_ROUTES) {
    const cp = await prisma.campaignPost.create({ data: { campaignId: camp.id, userId: U.S1.id, ref: `c-${Math.random()}`, account: "perso" } });
    const r = await call(ownerS1.cookie, route[0], fill(route[1], cp.id, camp.id), route[2]);
    if (r.status !== 405) controls.push({ ressource: "campaignPost", requete: `${route[0]} ${route[1]}`, statut: r.status, atteignable: ![401, 403, 404].includes(r.status) });
  }
}

for (const actor of actors) {
  for (const space of SPACES) {
    if (actor.own === space) continue;
    for (const [key, def] of Object.entries(R)) for (const route of def.routes) await attack(actor, key, def, space, route, false);
    for (const route of CAMPAIGN_POST_ROUTES) {
      const def = R.campaign;
      const id = ids[space].campaignPost, parent = ids[space].campaign;
      const r = await call(actor.cookie, route[0], fill(route[1], id, parent), route[2]);
      if (r.status === 405) continue;
      const leakedMarkers = markers.filter((m) => r.text.includes(m) && !(actor.own && m === mk(actor.own)));
      const verdict = leakedMarkers.length ? "FUITE" : [401, 403, 404].includes(r.status) ? "bloquée" : r.status >= 500 ? "ERREUR 5xx" : "à examiner";
      const row = { acteur: actor.name, victime: space, ressource: "campaignPost", requete: `${route[0]} ${route[1]}`, statut: r.status, verdict };
      results.push(row); if (verdict === "FUITE") leaks.push(row);
      void def;
    }
  }
  // Listes
  for (const path of LISTS) {
    const r = await call(actor.cookie, "GET", path);
    const leaked = markers.filter((m) => r.text.includes(m) && !(actor.own && m === mk(actor.own)));
    const row = { acteur: actor.name, victime: "(listes)", ressource: path, requete: `GET ${path}`, statut: r.status, verdict: leaked.length ? "FUITE" : "bloquée" };
    results.push(row); if (leaked.length) leaks.push({ ...row, marqueurs: leaked });
  }
}

// Agence : routes propres aux agences
const agencyRoutes = [["GET", "/api/agency/clients/:c"], ["PATCH", "/api/agency/clients/:c", BODY], ["DELETE", "/api/agency/clients/:c"], ["GET", "/api/agency/clients/:c/approval"], ["POST", "/api/agency/clients/:c/approval", {}], ["GET", "/api/agency/clients/:c/quota"], ["PUT", "/api/agency/clients/:c/quota", { limits: {} }], ["GET", "/api/agency/clients/:c/report"], ["POST", "/api/agency/clients/:c/report-link", {}]];
const agencyAttackers = [["S1", cookies.S1], ["S2", cookies.S2], ["B1", cookies.B1], ["OB", cookies.OB], ["A1 (client)", cookies.A1], ["CA (collaborateur cloisonné)", cookies.CA]];
for (const [victimKey, victim] of [["A1", U.A1], ["A2", U.A2]]) {
  for (const [name, cookie] of agencyAttackers) {
    if (name === "CA (collaborateur cloisonné)" && victimKey === "A1") continue; // accès légitime
    for (const [m, tpl, body] of agencyRoutes) {
      const r = await call(cookie, m, tpl.replace(":c", victim.id), body);
      if (r.status === 405) continue;
      const stillThere = m === "DELETE" ? !!(await prisma.user.findUnique({ where: { id: victim.id } })) : true;
      const leaked = markers.filter((x) => r.text.includes(x));
      const verdict = leaked.length || !stillThere ? "FUITE" : [401, 403, 404].includes(r.status) ? "bloquée" : "à examiner";
      const row = { acteur: name, victime: victimKey, ressource: "agency/clients", requete: `${m} ${tpl}`, statut: r.status, verdict };
      results.push(row); if (verdict === "FUITE") leaks.push(row);
    }
  }
}
// Impersonation interdite
for (const [name, c] of Object.entries(notAllowed)) { const row = { acteur: name, victime: "(impersonation)", ressource: "agency/impersonate", requete: "POST /api/agency/impersonate", statut: c ? 200 : "refusée", verdict: c ? "FUITE" : "bloquée" }; results.push(row); if (c) leaks.push(row); }

// Liens d'approbation (client sans compte) : le jeton d'un client ne donne accès qu'aux posts de CE client
const approval = [];
for (const [tokSpace, otherSpace] of [["A1", "A2"], ["A1", "B1"], ["A1", "S1"], ["B1", "A1"]]) {
  const draftOther = ids[otherSpace].draft;
  for (const [m, body] of [["GET", null], ["POST", { action: "approve" }], ["POST", { action: "comment", comment: "HACKED" }]]) {
    const r = await call("", m, `/api/approve/${ids[tokSpace].approvalToken}/${draftOther}`, body);
    const leaked = markers.filter((x) => r.text.includes(x) && x !== mk(tokSpace));
    const d = await prisma.draft.findUnique({ where: { id: draftOther } });
    const modified = d && d.status !== "brouillon" && d.status !== undefined && d.text !== mk(otherSpace);
    const verdict = leaked.length || modified ? "FUITE" : [401, 403, 404, 405].includes(r.status) ? "bloquée" : "à examiner";
    const row = { acteur: `lien d'approbation de ${tokSpace}`, victime: otherSpace, ressource: "approve/[token]/[draftId]", requete: `${m}`, statut: r.status, verdict };
    approval.push(row); results.push(row); if (verdict === "FUITE") leaks.push(row);
  }
  const rl = await call("", "GET", `/api/approve/${ids[tokSpace].approvalToken}`);
  const leakedList = markers.filter((x) => rl.text.includes(x) && x !== mk(tokSpace));
  const rowL = { acteur: `lien d'approbation de ${tokSpace}`, victime: "(liste)", ressource: "approve/[token]", requete: "GET", statut: rl.status, verdict: leakedList.length ? "FUITE" : "bloquée" };
  results.push(rowL); if (leakedList.length) leaks.push(rowL);
}
// Jeton inventé
const bogus = await call("", "GET", `/api/approve/${"b".repeat(48)}`);
results.push({ acteur: "anonyme", victime: "-", ressource: "approve/[token]", requete: "GET jeton inventé", statut: bogus.status, verdict: [401, 403, 404].includes(bogus.status) ? "bloquée" : "à examiner" });

// Anonyme : aucune route de données sans session
const anon = [];
for (const [key, def] of Object.entries(R)) for (const route of def.routes) {
  const r = await call("", route[0], fill(route[1], ids.S1[key], ids.S1.campaign), route[2]);
  if (r.status === 405) continue;
  const leaked = markers.filter((x) => r.text.includes(x));
  const row = { acteur: "anonyme", victime: "S1", ressource: key, requete: `${route[0]} ${route[1]}`, statut: r.status, verdict: leaked.length ? "FUITE" : [401, 403, 404].includes(r.status) ? "bloquée" : "à examiner" };
  anon.push(row); results.push(row); if (leaked.length) leaks.push(row);
}
// Fichiers servis par adresse secrète (conception) : l'adresse n'est pas listée aux autres espaces (voir LISTS) ; ici on vérifie seulement qu'on ne peut pas sortir du dossier
const traversal = [];
for (const p of ["/api/images/media/..%2F..%2Fpackage.json", "/api/images/logos/..%2F..%2Fpackage.json", "/api/images/%2e%2e%2f%2e%2e%2fpackage.json", "/api/videos/..%2F..%2Fpackage.json"]) {
  const r = await call("", "GET", p);
  const row = { acteur: "anonyme", victime: "-", ressource: "fichiers", requete: `GET ${p}`, statut: r.status, verdict: r.text.includes('"name"') && r.text.includes('"dependencies"') ? "FUITE" : "bloquée" };
  traversal.push(row); results.push(row); if (row.verdict === "FUITE") leaks.push(row);
}

// ── Synthèse ───────────────────────────────────────────────────────────────
const by = (v) => results.filter((r) => r.verdict === v || (v === "bloquée" && r.verdict.startsWith("bloquée"))).length;
const summary = { base: BASE, tag: TAG, date: new Date().toISOString(), attaques: results.length, bloquees: by("bloquée"), fuites: by("FUITE"), aExaminer: by("à examiner"), erreurs5xx: by("ERREUR 5xx"), temoinsPositifs: controls.length, temoinsAtteignables: controls.filter((c) => c.atteignable).length };
console.log(JSON.stringify(summary, null, 2));
if (leaks.length) { console.log("\nFUITES :"); for (const l of leaks) console.log(" -", JSON.stringify(l)); }
const exam = results.filter((r) => r.verdict === "à examiner" || r.verdict === "ERREUR 5xx");
if (exam.length) { console.log("\nÀ EXAMINER / 5xx :"); for (const l of exam) console.log(" -", `${l.acteur} → ${l.victime} ${l.requete} [${l.statut}] ${l.verdict}`); }
const unreachable = controls.filter((c) => !c.atteignable);
if (unreachable.length) { console.log("\nTémoins positifs non atteignables (la route n'a pas pu être exercée sur la ressource propre) :"); for (const c of unreachable) console.log(" -", c.requete, c.statut); }
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ summary, leaks, aExaminer: exam, controls, results }, null, 1));

// Nettoyage du banc
await prisma.user.deleteMany({ where: { email: { startsWith: TAG.toLowerCase() } } });
await prisma.agency.deleteMany({ where: { id: { in: [agencyA.id, agencyB.id] } } });
await prisma.$disconnect();
process.exit(leaks.length ? 1 : 0);
