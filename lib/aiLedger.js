import { AsyncLocalStorage } from "node:async_hooks";
import { prisma } from "./db";
import { sendMail } from "./mailer";
import { AiBudget, budgetConfig } from "./aiBudget";
import { pricingConfig, operationOf, providerOf, costOf, estimateUsd, featureOfPath, dayKey, monthKey } from "./aiPricing";
import { sessionFromToken, SESSION_COOKIE } from "./sessionToken";

// Registre de consommation IA et plafonds (phase 2). Appelé par le garde central lib/aiGuard.js, qui voit TOUS les appels sortants vers
// Anthropic et OpenAI (routes, tâches planifiées, imports) sans qu'aucune route ait à être modifiée.
// RGPD : seules des mesures et des identifiants internes sont enregistrés — jamais de texte, de prompt, de réponse ni d'adresse e-mail.
const g = globalThis;

// Contexte explicite pour les tâches hors requête (planificateur…) : runWithAiContext({ feature, userId }, async () => …)
const als = (g.__aiContext ??= new AsyncLocalStorage());
export const runWithAiContext = (ctx, fn) => als.run(ctx, fn);

// Tâche automatique (contexte explicite sans utilisateur) qui traite un utilisateur donné : ses appels lui sont rattachés.
// Sans effet dans une requête d'utilisateur (déjà attribuée à sa session) ni quand le contexte nomme déjà un utilisateur.
export function withAiUser(userId, fn) {
  const ctx = als.getStore();
  if (!userId || !ctx || ctx.userId) return fn();
  return als.run({ ...ctx, userId }, fn);
}

function budget() {
  if (!g.__aiBudget) {
    const cfg = budgetConfig();
    g.__aiBudget = new AiBudget({
      capUsd: cfg.dailyEur * pricingConfig().usdPerEur,
      agencyCapUsd: (id) => (agencyOverrides.get(id)?.eur ?? cfg.agencyMonthlyEur) * pricingConfig().usdPerEur,
    });
  }
  return g.__aiBudget;
}
const agencyOverrides = (g.__aiAgencyCaps ??= new Map()); // agencyId → { eur, at }
const agencyOf = (g.__aiAgencyOf ??= new Map()); // userId → { id, at }
const seeded = (g.__aiSeeded ??= new Map()); // clé → promesse d'initialisation (les appels simultanés l'attendent tous)
const TTL = 5 * 60_000;

// À quel espace et à quelle fonctionnalité l'appel se rattache-t-il ? (requête en cours, sinon contexte explicite, sinon « automatique »)
async function attribution() {
  const ctx = als.getStore();
  if (ctx) return { feature: ctx.feature ?? "automatique", userId: ctx.userId ?? null };
  try {
    const { headers, cookies } = await import("next/headers");
    const h = await headers();
    const route = h.get("x-vercea-route");
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    const s = await sessionFromToken(token);
    return { feature: route ? featureOfPath(route) : "automatique", userId: s ? s.clientId ?? s.userId : null };
  } catch {
    return { feature: "automatique", userId: null };
  }
}

async function agencyIdFor(userId) {
  if (!userId) return null;
  const hit = agencyOf.get(userId);
  if (hit && Date.now() - hit.at < TTL) return hit.id;
  let id = null;
  try {
    const u = await prisma.user.findUnique({ where: { id: userId }, select: { agencyId: true } });
    id = u?.agencyId ?? null;
    if (!id) id = (await prisma.agencyMember.findUnique({ where: { userId }, select: { agencyId: true } }))?.agencyId ?? null;
    if (id) {
      const ag = await prisma.agency.findUnique({ where: { id }, select: { aiMonthlyBudgetEur: true } });
      if (ag?.aiMonthlyBudgetEur > 0) agencyOverrides.set(id, { eur: ag.aiMonthlyBudgetEur, at: Date.now() });
    }
  } catch {}
  agencyOf.set(userId, { id, at: Date.now() });
  return id;
}

// Reprend les dépenses déjà enregistrées (redémarrage du processus en cours de journée) pour ne pas remettre les plafonds à zéro
async function seed(agencyId) {
  const b = budget();
  const day = dayKey();
  // Une seule initialisation par compteur, ATTENDUE par tous les appels simultanés : sinon un second appel réserverait contre un compteur vide
  // et pourrait partir alors que le budget enregistré est déjà épuisé. En cas d'échec, la clé est libérée : un appel suivant réessaie.
  const once = (key, load) => {
    if (!seeded.has(key)) seeded.set(key, load().catch(() => { seeded.delete(key); }));
    return seeded.get(key);
  };
  await once(`d:${day}`, async () => {
    const r = await prisma.aiCall.aggregate({ _sum: { costMicroUsd: true }, where: { day } });
    b.seedDay(day, (r._sum.costMicroUsd ?? 0) / 1e6);
  });
  const month = monthKey();
  if (agencyId) {
    await once(`a:${agencyId}:${month}`, async () => {
      const r = await prisma.aiCall.aggregate({ _sum: { costMicroUsd: true }, where: { agencyId, day: { startsWith: month } } });
      b.seedAgency(agencyId, month, (r._sum.costMicroUsd ?? 0) / 1e6);
    });
  }
}

async function adminEmails() {
  const env = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  try {
    const rows = await prisma.user.findMany({ where: { role: "admin", disabled: false }, select: { email: true } });
    return [...new Set([...env, ...rows.map((r) => r.email.toLowerCase())])];
  } catch { return env; }
}

// Alerte aux seuils 50 / 80 / 100 % du budget quotidien : une fois par seuil et par jour (même après redémarrage), journal + e-mail aux administrateurs
async function alert(threshold) {
  const day = dayKey();
  try { await prisma.aiBudgetAlert.create({ data: { day, threshold } }); } catch { return; } // déjà envoyée
  const cfg = budgetConfig();
  const spentEur = budget().day(day).spent / pricingConfig().usdPerEur;
  const text = `Consommation IA du jour : ${threshold} % du budget quotidien atteint (${spentEur.toFixed(2)} € sur ${cfg.dailyEur} €).${threshold >= 100 ? " Les nouveaux appels IA sont refusés jusqu'à demain (le plafond se règle avec AI_DAILY_BUDGET_EUR)." : ""}`;
  console.warn(`[budget-ia] ${text}`);
  try {
    for (const to of await adminEmails()) await sendMail({ kind: "alerte-budget-ia", to, subject: `Vercéa — budget IA : ${threshold} % atteint`, text });
  } catch (e) { console.error("[budget-ia] e-mail d'alerte :", e.message); }
}

const refusal = (scope) => ({
  status: 503,
  body: JSON.stringify({ error: { type: "budget_exceeded", message: scope === "agence"
    ? "Le plafond de consommation IA de votre agence est atteint pour ce mois. Contactez le support pour le relever."
    : "Le service IA a atteint sa limite de consommation pour aujourd'hui. Réessayez demain ou contactez le support." } }),
});

function parseRequest(init) {
  const raw = typeof init?.body === "string" ? init.body : "";
  let model = null, maxTokens = 0;
  try { const b = JSON.parse(raw); model = b.model ?? null; maxTokens = Number(b.max_tokens ?? b.max_completion_tokens ?? 0) || 0; } catch {}
  return { model, maxTokens, bodyChars: raw.length };
}

function write(row) {
  prisma.aiCall.create({ data: row }).catch((e) => console.error("[ai-ledger]", e.message));
}

// Avant l'appel : réservation de budget. Renvoie { refuse: {status, body} } ou { ctx } à transmettre à `after`.
export async function before(url, init) {
  const operation = operationOf(url), provider = providerOf(url);
  const req = parseRequest(init);
  const { feature, userId } = await attribution();
  const agencyId = await agencyIdFor(userId);
  await seed(agencyId);
  const est = estimateUsd({ operation, model: req.model, bodyChars: req.bodyChars, maxTokens: req.maxTokens });
  const r = budget().reserve(est, { agencyId });
  const base = { at: Date.now(), operation, provider, model: req.model, feature, userId, agencyId, day: dayKey() };
  if (!r.ok) {
    write({ ...base, at: undefined, status: 503, blocked: true, durationMs: 0 });
    return { refuse: refusal(r.scope) };
  }
  return { ctx: { ...base, token: r.token, est } };
}

// Après l'appel : coût réel (lu dans « usage » de la réponse) à la place de la réservation, écriture au registre, alertes de seuil
export async function after(ctx, res, error) {
  const durationMs = Date.now() - ctx.at;
  let cost = { usd: 0, inputTokens: 0, outputTokens: 0, units: 0 }, estimated = false, status = res?.status ?? 0;
  if (res && res.ok) {
    try {
      const ct = res.headers.get("content-type") ?? "";
      if (!ct.includes("json")) throw new Error("not-json");
      const data = await res.clone().json();
      const images = ctx.operation === "images" ? (Array.isArray(data?.data) ? data.data.length : 1) : 0;
      cost = costOf({ operation: ctx.operation, model: data?.model ?? ctx.model, usage: data?.usage, images });
      if (!data?.usage && ctx.operation !== "images" && ctx.operation !== "audio") throw new Error("no-usage");
    } catch {
      estimated = true; // flux ou corps illisible : on garde l'estimation prudente de la réservation
      cost = { usd: ctx.est, inputTokens: 0, outputTokens: 0, units: ctx.operation === "images" || ctx.operation === "audio" ? 1 : 0 };
    }
  } else if (res && res.status >= 500) {
    cost = { usd: 0, inputTokens: 0, outputTokens: 0, units: 0 }; // échec côté fournisseur : en général non facturé
  }
  const crossed = budget().settle(ctx.token, cost.usd);
  write({
    day: ctx.day, provider: ctx.provider, model: ctx.model, operation: ctx.operation, feature: ctx.feature, userId: ctx.userId, agencyId: ctx.agencyId,
    status: error ? 0 : status, estimated, inputTokens: cost.inputTokens, outputTokens: cost.outputTokens, units: cost.units,
    costMicroUsd: Math.round(cost.usd * 1e6), durationMs,
  });
  for (const t of crossed) void alert(t);
}

export const budgetSnapshot = () => {
  const cfg = budgetConfig(), usd = pricingConfig().usdPerEur, d = budget().day();
  return { day: dayKey(), capEur: cfg.dailyEur, spentEur: d.spent / usd, reservedEur: d.reserved / usd, agencyMonthlyEur: cfg.agencyMonthlyEur };
};

// Conservation : 400 jours. Appelée chaque jour par instrumentation.js.
export const AI_CALL_RETENTION_DAYS = 400;
export async function purgeAiCalls() {
  const cutoff = dayKey(new Date(Date.now() - AI_CALL_RETENTION_DAYS * 86400000));
  const r = await prisma.aiCall.deleteMany({ where: { day: { lt: cutoff } } });
  await prisma.aiBudgetAlert.deleteMany({ where: { day: { lt: cutoff } } });
  return r.count;
}

// À la suppression d'un compte : les lignes du registre sont anonymisées (le coût global reste comptabilisé, plus aucun lien avec la personne).
export const anonymizeAiCalls = (userId) => prisma.aiCall.updateMany({ where: { userId }, data: { userId: null, agencyId: null } });
