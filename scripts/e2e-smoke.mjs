#!/usr/bin/env node
// Parcours de bout en bout dans un vrai navigateur (phase 2, chantier D) — BANC LOCAL (base jetable), application démarrée.
//   DATABASE_URL=postgresql://…local… node scripts/e2e-smoke.mjs [--base http://127.0.0.1:3100]
// Parcours : pages publiques ; démonstration éditoriale sans aucun appel IA ; génération anonyme refusée ; connexion d'un compte vérifié et
// ouverture de l'application ; compte non confirmé → écran de confirmation, sans accès aux données ; déconnexion.
import { createRequire } from "node:module";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
const { chromium } = createRequire(import.meta.url)("playwright");

const arg = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const BASE = arg("--base", "http://127.0.0.1:3100");
if (!/127\.0\.0\.1|localhost/.test(process.env.DATABASE_URL ?? "")) { console.error("Refus : base locale jetable requise."); process.exit(2); }
const prisma = new PrismaClient();
const TAG = `e2e${Date.now().toString(36)}`;
const PASSWORD = "E2e-test-2026-ok";
const hash = await bcrypt.hash(PASSWORD, 4);
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok }); console.log(`${ok ? "OK    " : "ÉCHEC "} ${name}${detail ? ` — ${detail}` : ""}`); };

const verified = await prisma.user.create({ data: { email: `${TAG}-ok@example.test`, password: hash, name: "Camille E2E", plan: "pro", trialEndsAt: new Date(Date.now() + 10 * 86400000), onboardedAt: new Date() } });
const unverified = await prisma.user.create({ data: { email: `${TAG}-nv@example.test`, password: hash, name: "Nouveau E2E", trialEndsAt: new Date(Date.now() + 14 * 86400000), emailVerificationRequired: true } });

const browser = await chromium.launch();
// Appels faits DEPUIS la page (cookie de session « secure » : le navigateur le renvoie, pas l'API de requête de Playwright sur http)
const inPage = (pg, path, init) => pg.evaluate(async ([u, i]) => { const r = await fetch(u, i); const t = await r.text(); return { status: r.status, text: t }; }, [path, init ?? {}]);
const jsonOf = (r) => { try { return JSON.parse(r.text); } catch { return {}; } };
try {
  // 1. pages publiques
  const pub = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await pub.newPage();
  const aiCalls = [];
  page.on("request", (r) => { if (/\/api\/(generate|chat|score|advisor|repurpose|transcribe)/.test(r.url())) aiCalls.push(r.url()); });
  for (const path of ["/", "/tarifs", "/fonctionnalites", "/confidentialite", "/demo-editoriale"]) {
    const res = await page.goto(BASE + path, { waitUntil: "domcontentloaded" });
    check(`page publique ${path} : 200`, res?.status() === 200, String(res?.status()));
  }
  check("page publique : titre « Vercéa » présent", /Vercéa/i.test(await page.title()) || (await page.locator("body").innerText()).includes("Vercéa"));
  await page.waitForTimeout(1500);
  check("démonstration éditoriale : aucun appel à une route IA", aiCalls.length === 0, aiCalls.join(", "));
  // 2. génération anonyme refusée
  const anon = await pub.request.post(BASE + "/api/generate", { data: { theme: "test" } });
  check("génération sans compte : refusée (401)", anon.status() === 401, String(anon.status()));
  const anonMe = await (await pub.request.get(BASE + "/api/auth/me")).json();
  check("sans compte : aucune donnée utilisateur", anonMe.user === null);

  // 3. connexion d'un compte vérifié
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p2 = await ctx.newPage();
  let loginStatus = null;
  p2.on("response", (r) => { if (r.url().includes("/api/auth/login")) loginStatus = r.status(); });
  await p2.goto(BASE + "/app", { waitUntil: "networkidle" });
  await p2.getByRole("button", { name: /se connecter/i }).first().click();
  await p2.locator('input[name="email"]').first().fill(verified.email);
  await p2.locator('input[name="password"]').first().fill(PASSWORD);
  await p2.locator('form button[type="submit"]').first().click();
  await p2.waitForResponse((r) => r.url().includes("/api/auth/login"), { timeout: 15000 }).catch(() => {});
  await p2.waitForTimeout(2500);
  const me = jsonOf(await inPage(p2, "/api/auth/me"));
  check("connexion : session ouverte pour le bon compte", me.user?.email === verified.email, `login=${loginStatus} ; ${me.user?.email}`);
  const txt = await p2.locator("body").innerText();
  check("application ouverte (tableau de bord, pas d'erreur ni de confirmation)", /Écrire/.test(txt) && /Mes posts/.test(txt) && !/Confirmez votre adresse/.test(txt) && !/Application error/i.test(txt));
  const mine = await inPage(p2, "/api/drafts");
  check("lecture de ses brouillons : autorisée", mine.status === 200, String(mine.status));
  const exp = await inPage(p2, "/api/account/export");
  check("export du compte : fichier JSON sans mot de passe", exp.status === 200 && !/"password"|\$2[aby]\$/.test(exp.text), String(exp.status));
  await inPage(p2, "/api/auth/logout", { method: "POST" });
  check("déconnexion : plus de session", jsonOf(await inPage(p2, "/api/auth/me")).user === null);

  // 4. compte non confirmé
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const p3 = await ctx2.newPage();
  await p3.goto(BASE + "/app", { waitUntil: "networkidle" });
  await p3.getByRole("button", { name: /se connecter/i }).first().click();
  await p3.locator('input[name="email"]').first().fill(unverified.email);
  await p3.locator('input[name="password"]').first().fill(PASSWORD);
  await p3.locator('form button[type="submit"]').first().click();
  await p3.waitForTimeout(3000);
  check("compte non confirmé : écran « Confirmez votre adresse e-mail »", /Confirmez votre adresse e-mail/.test(await p3.locator("body").innerText()));
  const w = await inPage(p3, "/api/drafts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "simple", theme: "T", expertise: "E", tone: "P", maxChars: 1300, text: "x" }) });
  check("compte non confirmé : écriture refusée (403 email_unverified)", w.status === 403 && jsonOf(w).code === "email_unverified", String(w.status));
} finally {
  await browser.close();
  await prisma.user.deleteMany({ where: { email: { startsWith: TAG } } }).catch(() => {});
  await prisma.$disconnect();
}
const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length} vérifications, ${bad.length} échec(s)`);
process.exit(bad.length ? 1 : 0);
