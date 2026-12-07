#!/usr/bin/env node
// Cas de défaillance (phase 2, chantier D) — BANC LOCAL SEULEMENT (base jetable + faux LinkedIn local + webhooks Stripe signés localement).
//   Serveur à démarrer avec : LINKEDIN_API_BASE=http://127.0.0.1:4400 CRON_SECRET=cron-bench STRIPE_SECRET_KEY=sk_test_bench
//   STRIPE_WEBHOOK_SECRET=whsec_bench TOKEN_ENCRYPTION_KEY=<64 hex> ; puis : DATABASE_URL=postgresql://…local… node scripts/failure-cases-bench.mjs
// Scénarios : publication réussie / refusée (500) / session expirée (401) / doublon (422) / jeton expiré (aucun appel à LinkedIn) /
// accès d'agence terminé ; abonnement : création, renouvellement, échec de paiement, reprise, résiliation, relecture du même événement,
// signature fausse, événement inconnu. AUCUN appel réseau externe : tout est simulé.
import http from "node:http";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { encryptToken } from "../lib/crypto.js";

const BASE = process.env.BASE || "http://127.0.0.1:3100";
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? "")) { console.error("Refus : base locale jetable requise."); process.exit(2); }
const prisma = new PrismaClient();
const TAG = `fail${Date.now().toString(36)}`;
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? "OK    " : "ÉCHEC "} ${name}${detail ? ` — ${detail}` : ""}`); };

// Faux LinkedIn : mode piloté par le test
let mode = "ok"; let calls = [];
const li = http.createServer((req, res) => {
  calls.push(`${req.method} ${req.url.split("?")[0]}`);
  req.resume();
  req.on("end", () => {
    if (!req.url.startsWith("/rest/posts")) { res.writeHead(404); return res.end("{}"); }
    if (mode === "500") { res.writeHead(500, { "content-type": "application/json" }); return res.end(JSON.stringify({ message: "Service indisponible" })); }
    if (mode === "401") { res.writeHead(401); return res.end("{}"); }
    if (mode === "422dup") { res.writeHead(422, { "content-type": "application/json" }); return res.end(JSON.stringify({ message: "Content is a duplicate" })); }
    res.writeHead(201, { "x-restli-id": `urn:li:share:${Date.now()}` }); res.end();
  });
});
await new Promise((r) => li.listen(4400, "127.0.0.1", r));

const hash = await bcrypt.hash("Failure-test-2026", 4);
const mk = (k, extra = {}) => prisma.user.create({ data: { email: `${TAG}-${k}@example.test`, password: hash, name: k, trialEndsAt: new Date(Date.now() + 5 * 86400000), ...extra } });
const person = async (u, over = {}) => prisma.linkedInAccount.create({ data: { userId: u.id, personToken: encryptToken("tok-person"), personSub: `sub${u.id.slice(-6)}`, personExpiresAt: new Date(Date.now() + 30 * 86400000), ...over } });
const mkDraft = (u, over = {}) => prisma.draft.create({ data: { userId: u.id, type: "simple", theme: "T", expertise: "E", tone: "Pro", maxChars: 1300, text: `Texte de test ${TAG} ${Math.random()}`, status: "programmé", scheduledAt: new Date(Date.now() - 60000), ...over } });
const cron = () => fetch(`${BASE}/api/cron/publish-due`, { headers: { authorization: "Bearer cron-bench" } }).then((r) => r.json());
const draftOf = (id) => prisma.draft.findUnique({ where: { id }, select: { status: true, publishError: true, postId: true } });

try {
  // ── Publication ─────────────────────────────────────────────
  check("cron : sans secret → 401", (await fetch(`${BASE}/api/cron/publish-due`)).status === 401);
  for (const [label, m, expectStatus, expectMsg] of [["publication réussie", "ok", "publié", null], ["LinkedIn en panne (500)", "500", "erreur", /refusé la publication \(500\)/], ["session expirée (401)", "401", "erreur", /Session LinkedIn expirée/], ["contenu en doublon (422)", "422dup", "erreur", /identique/]]) {
    const u = await mk(`pub-${m}`); await person(u); const d = await mkDraft(u); mode = m; calls = [];
    const r = await cron(); const after = await draftOf(d.id);
    check(`${label} : statut « ${expectStatus} »`, after.status === expectStatus, `statut=${after.status}${after.publishError ? ` ; message=${after.publishError.slice(0, 70)}` : ""}`);
    if (expectMsg) check(`${label} : message d'erreur lisible conservé`, expectMsg.test(after.publishError ?? ""));
    else check(`${label} : identifiant LinkedIn enregistré`, !!after.postId);
    check(`${label} : compte rendu du passage cohérent`, expectStatus === "publié" ? r.published >= 1 : r.failed >= 1, JSON.stringify(r));
  }
  { // une erreur ne se rejoue pas toute seule (pas de boucle de republication)
    const u = await mk("noloop"); await person(u); const d = await mkDraft(u); mode = "500"; await cron(); mode = "ok"; calls = []; await cron();
    const after = await draftOf(d.id);
    check("après une erreur, le post n'est pas republié automatiquement", after.status === "erreur" && !calls.some((c) => c.startsWith("POST /rest/posts")), `statut=${after.status}`);
  }
  { // jeton expiré : refus avant tout appel à LinkedIn
    const u = await mk("tokexp"); await person(u, { personExpiresAt: new Date(Date.now() - 86400000) }); const d = await mkDraft(u); mode = "ok"; calls = [];
    await cron(); const after = await draftOf(d.id);
    check("jeton expiré : post en erreur « reconnectez votre compte »", after.status === "erreur" && /expiré/.test(after.publishError ?? ""), after.publishError ?? "");
    check("jeton expiré : aucun appel à LinkedIn", calls.length === 0, `${calls.length} appel(s)`);
  }
  { // pas de compte LinkedIn connecté
    const u = await mk("noacc"); const d = await mkDraft(u); await cron(); const after = await draftOf(d.id);
    check("compte LinkedIn non connecté : post en erreur", after.status === "erreur" && /non connecté/.test(after.publishError ?? ""), after.publishError ?? "");
  }
  { // client d'agence dont l'accès (essai) est terminé : le post ne part pas
    const ag = await prisma.agency.create({ data: { name: `Agence ${TAG}` } });
    const owner = await mk("agowner", { trialEndsAt: new Date(Date.now() - 86400000), plan: "agence" });
    await prisma.agencyMember.create({ data: { agencyId: ag.id, userId: owner.id, role: "owner" } });
    const cl = await mk("agclient", { agencyId: ag.id }); await person(cl); const d = await mkDraft(cl); mode = "ok"; calls = [];
    await cron(); const after = await draftOf(d.id);
    check("client d'agence, accès de l'agence terminé : le post ne part pas", after.status === "erreur" && calls.length === 0, `statut=${after.status} ; ${after.publishError?.slice(0, 60) ?? ""}`);
    const notif = await prisma.agencyNotification.findFirst({ where: { agencyId: ag.id, kind: "publish_error" } });
    check("client d'agence : l'équipe est prévenue (cloche)", !!notif);
  }

  // ── Abonnement (webhooks signés) ────────────────────────────
  const secret = "whsec_bench";
  const sign = (payload, s = secret) => { const t = Math.floor(Date.now() / 1000); const sig = crypto.createHmac("sha256", s).update(`${t}.${payload}`).digest("hex"); return `t=${t},v1=${sig}`; };
  const hook = async (type, object, { badSig = false } = {}) => {
    const payload = JSON.stringify({ id: `evt_${crypto.randomUUID()}`, object: "event", type, data: { object } });
    const r = await fetch(`${BASE}/api/stripe/webhook`, { method: "POST", headers: { "stripe-signature": badSig ? sign(payload, "whsec_autre") : sign(payload), "content-type": "application/json" }, body: payload });
    return r.status;
  };
  const sub = (u, status, extra = {}) => ({ id: `sub_${u.id.slice(-8)}`, object: "subscription", customer: `cus_${u.id.slice(-8)}`, status, metadata: { userId: u.id }, items: { data: [{ price: { id: "price_inconnu" } }] }, current_period_end: Math.floor(Date.now() / 1000) + 30 * 86400, cancel_at_period_end: false, ...extra });
  const state = (u) => prisma.user.findUnique({ where: { id: u.id }, select: { subscriptionStatus: true, currentPeriodEnd: true, cancelAtPeriodEnd: true } });
  const u = await mk("billing", { trialEndsAt: new Date(Date.now() - 86400000) }); // essai terminé : seul l'abonnement donne l'accès
  // Connexion une seule fois (la connexion est limitée en débit) ; l'accès réel est sondé par une route protégée par checkAccess
  const lr = await fetch(`${BASE}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: u.email, password: "Failure-test-2026" }) });
  const cookie = lr.headers.get("set-cookie")?.split(";")[0] ?? "";
  if (!cookie) throw new Error(`connexion de test impossible (${lr.status})`);
  const accessOk = async () => {
    const r = await fetch(`${BASE}/api/drafts`, { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify({ type: "simple", theme: "T", expertise: "E", tone: "Pro", maxChars: 1300, text: "sonde d'accès" }) });
    if (r.status === 401) throw new Error("session de test perdue");
    const j = await r.json().catch(() => ({})); return j.code !== "trial_expired";
  };
  check("essai terminé sans abonnement : accès refusé", (await accessOk()) === false);
  check("webhook : signature fausse refusée (400)", (await hook("customer.subscription.updated", sub(u, "active"), { badSig: true })) === 400);
  check("webhook : abonnement créé → actif, accès rétabli", (await hook("customer.subscription.created", sub(u, "active"))) === 200 && (await state(u)).subscriptionStatus === "active" && (await accessOk()));
  const newEnd = Math.floor(Date.now() / 1000) + 60 * 86400;
  check("renouvellement : fin de période repoussée", (await hook("customer.subscription.updated", sub(u, "active", { current_period_end: newEnd }))) === 200 && Math.abs((await state(u)).currentPeriodEnd.getTime() / 1000 - newEnd) < 2);
  check("relecture du même événement : sans effet de bord", (await hook("customer.subscription.updated", sub(u, "active", { current_period_end: newEnd }))) === 200 && (await state(u)).subscriptionStatus === "active");
  check("échec de paiement (past_due) : tolérance, accès conservé", (await hook("customer.subscription.updated", sub(u, "past_due"))) === 200 && (await state(u)).subscriptionStatus === "past_due" && (await accessOk()));
  check("événement d'échec de paiement : traité sans erreur", (await hook("invoice.payment_failed", { id: "in_bench", customer: `cus_${u.id.slice(-8)}` })) === 200);
  check("reprise après régularisation : actif", (await hook("customer.subscription.updated", sub(u, "active"))) === 200 && (await state(u)).subscriptionStatus === "active");
  check("résiliation programmée : drapeau enregistré, accès conservé", (await hook("customer.subscription.updated", sub(u, "active", { cancel_at_period_end: true }))) === 200 && (await state(u)).cancelAtPeriodEnd === true && (await accessOk()));
  check("abonnement supprimé : accès retiré (essai terminé)", (await hook("customer.subscription.deleted", sub(u, "canceled"))) === 200 && (await state(u)).subscriptionStatus === "canceled" && (await accessOk()) === false);
  check("événement inconnu : accepté et ignoré", (await hook("charge.refunded", { id: "ch_bench" })) === 200);
} finally {
  li.close();
  await prisma.agencyNotification.deleteMany({ where: { agency: { name: { contains: TAG } } } }).catch(() => {});
  await prisma.agency.deleteMany({ where: { name: { contains: TAG } } }).catch(() => {});
  await prisma.user.deleteMany({ where: { email: { startsWith: TAG } } }).catch(() => {});
  await prisma.$disconnect();
}
const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length} vérifications, ${bad.length} échec(s)`);
process.exit(bad.length ? 1 : 0);
