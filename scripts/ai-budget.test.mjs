import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { priceForModel, operationOf, providerOf, costOf, estimateUsd, categoryOf, featureOfPath, dayKey, monthKey, pricingConfig } from "../lib/aiPricing.js";
import { AiBudget, budgetConfig, crossedThresholds, ALERT_THRESHOLDS } from "../lib/aiBudget.js";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("tarifs : modèles reconnus, modèle inconnu = tarif Sonnet (prudent)", () => {
  assert.deepEqual(priceForModel("claude-haiku-5-5"), { in: 1, out: 5 });
  assert.deepEqual(priceForModel("claude-sonnet-5-5"), { in: 3, out: 15 });
  assert.deepEqual(priceForModel("claude-quelque-chose"), { in: 3, out: 15 });
  assert.equal(priceForModel("text-embedding-3-small").in, 0.02);
});

test("coût réel : jetons entrants et sortants, images, transcription", () => {
  const c = costOf({ operation: "messages", model: "claude-sonnet-5-5", usage: { input_tokens: 1_000_000, output_tokens: 100_000 } });
  assert.equal(c.usd, 3 + 1.5);
  assert.equal(c.inputTokens, 1_000_000);
  assert.equal(costOf({ operation: "images", model: "x", images: 2 }, pricingConfig({ AI_PRICE_IMAGE_USD: "0.1" })).usd, 0.2);
  assert.equal(costOf({ operation: "audio" }, { usdPerEur: 1, imageUsd: 0, audioCallUsd: 0.05 }).usd, 0.05);
  assert.equal(costOf({ operation: "messages", model: "claude-haiku-5-5", usage: undefined }).usd, 0);
});

test("estimation prudente avant appel : sortie au maximum autorisé", () => {
  const e = estimateUsd({ operation: "messages", model: "claude-sonnet-5-5", bodyChars: 30_000, maxTokens: 4096 });
  assert.ok(e > (10_000 / 1e6) * 3 + (4096 / 1e6) * 15 - 1e-9);
  assert.ok(estimateUsd({ operation: "images" }) > 0);
});

test("adresses : opération, fournisseur, fonctionnalité, rubrique", () => {
  assert.equal(operationOf("https://api.anthropic.com/v1/messages"), "messages");
  assert.equal(operationOf("https://api.openai.com/v1/images/generations"), "images");
  assert.equal(operationOf("https://api.openai.com/v1/audio/transcriptions"), "audio");
  assert.equal(operationOf("https://api.openai.com/v1/embeddings"), "embeddings");
  assert.equal(providerOf("https://api.openai.com/v1/x"), "openai");
  assert.equal(featureOfPath("/api/events/cmxadtq1j00007dyfrlewbckr/generate"), "/api/events/:id/generate");
  assert.equal(featureOfPath("/api/generate?x=1"), "/api/generate");
  assert.equal(categoryOf("/api/generate"), "génération de posts");
  assert.equal(categoryOf("/api/campaign/outline"), "campagnes");
  assert.equal(categoryOf("/api/sources/suggest"), "connaissances et médias");
  assert.equal(categoryOf("/api/advisor/verify"), "conseiller éditorial");
  assert.equal(categoryOf("/api/chat"), "assistant public");
  assert.equal(categoryOf("automatique"), "automatique");
  assert.match(dayKey(new Date("2026-12-05T12:00:00Z")), /^2026-12-05$/);
  assert.equal(monthKey(new Date("2026-12-05T12:00:00Z")), "2026-12");
});

test("plafond global : 20 € par jour par défaut, configurable, 0 = désactivé", () => {
  assert.deepEqual(budgetConfig({}), { dailyEur: 20, agencyMonthlyEur: 0 });
  assert.equal(budgetConfig({ AI_DAILY_BUDGET_EUR: "35" }).dailyEur, 35);
  assert.equal(budgetConfig({ AI_DAILY_BUDGET_EUR: "0" }).dailyEur, 0);
  assert.equal(budgetConfig({ AI_DAILY_BUDGET_EUR: "abc" }).dailyEur, 20);
  assert.equal(budgetConfig({ AGENCY_AI_MONTHLY_BUDGET_EUR: "150" }).agencyMonthlyEur, 150);
});

test("appels simultanés : chaque appel en cours réserve son pire cas", () => {
  const b = new AiBudget({ capUsd: 1 });
  const a = b.reserve(0.4), c = b.reserve(0.4);
  assert.ok(a.ok && c.ok);
  const d = b.reserve(0.4); // 0,4 + 0,4 déjà réservés : le troisième ne passe pas, même si rien n'est encore dépensé
  assert.equal(d.ok, false);
  assert.equal(d.scope, "global");
  b.settle(a.token, 0.05); // coût réel bien inférieur : la place se libère
  assert.equal(b.reserve(0.4).ok, true);
});

test("nouvelles tentatives et tâches automatiques consomment le même budget", () => {
  const b = new AiBudget({ capUsd: 0.1 });
  for (let i = 0; i < 5; i++) { const r = b.reserve(0.02); assert.ok(r.ok); b.settle(r.token, 0.02); } // 5 tentatives = 0,10
  assert.equal(b.reserve(0.01).ok, false);
});

test("seuils d'alerte 50 / 80 / 100 % : franchis une seule fois, y compris en un seul bond", () => {
  assert.deepEqual(ALERT_THRESHOLDS, [50, 80, 100]);
  assert.deepEqual(crossedThresholds(0, 0.49, 1), []);
  assert.deepEqual(crossedThresholds(0.49, 0.5, 1), [50]);
  assert.deepEqual(crossedThresholds(0.5, 0.79, 1), []);
  assert.deepEqual(crossedThresholds(0.79, 0.81, 1), [80]);
  assert.deepEqual(crossedThresholds(0.2, 1.2, 1), [50, 80, 100]);
  assert.deepEqual(crossedThresholds(0, 5, 0), [], "plafond désactivé : aucune alerte");
  const b = new AiBudget({ capUsd: 1 });
  let r = b.reserve(0.6); assert.deepEqual(b.settle(r.token, 0.6), [50]);
  r = b.reserve(0.25); assert.deepEqual(b.settle(r.token, 0.25), [80]);
  r = b.reserve(0.1); assert.deepEqual(b.settle(r.token, 0.2), [100]);
});

test("plafond par agence : mensuel, indépendant du plafond global, inactif sans valeur", () => {
  const caps = { A1: 0.3 };
  const b = new AiBudget({ capUsd: 100, agencyCapUsd: (id) => caps[id] ?? 0 });
  let r = b.reserve(0.2, { agencyId: "A1" }); assert.ok(r.ok); b.settle(r.token, 0.2);
  const refused = b.reserve(0.2, { agencyId: "A1" });
  assert.equal(refused.ok, false);
  assert.equal(refused.scope, "agence");
  assert.equal(b.reserve(0.2, { agencyId: "A2" }).ok, true, "une autre agence sans plafond n'est pas concernée");
  assert.equal(b.reserve(0.2).ok, true, "un espace sans agence non plus");
  const nextMonth = new Date(Date.now() + 40 * 86400000);
  assert.equal(b.reserve(0.2, { agencyId: "A1", now: nextMonth }).ok, true, "le compteur repart au mois suivant");
});

test("un plafond refusé n'entame pas le budget (aucune réservation fantôme)", () => {
  const b = new AiBudget({ capUsd: 1, agencyCapUsd: () => 0.1 });
  assert.equal(b.reserve(0.5, { agencyId: "A" }).ok, false);
  assert.equal(b.day().reserved, 0);
});

test("registre : aucun contenu ni donnée personnelle dans le modèle AiCall", () => {
  const schema = read("prisma/schema.prisma");
  const model = schema.slice(schema.indexOf("model AiCall {"), schema.indexOf("model AiBudgetAlert"));
  for (const bad of [/\bprompt\b\s+String/i, /\btext\b\s+String/i, /\bcontent\b\s+String/i, /\bemail\b\s+String/i, /\bresponse\b\s+String/i, /\bbody\b\s+String/i]) {
    assert.doesNotMatch(model, bad);
  }
  assert.match(model, /userId\s+String\?/);
  assert.match(model, /costMicroUsd\s+Int/);
});

test("câblage : le garde central consulte le registre, avant et après chaque appel IA ; moteur gelé intact", () => {
  const guard = read("lib/aiGuard.js");
  assert.match(guard, /led\.before\(url, init\)/);
  assert.match(guard, /led\.after\(ctx, res, null\)/);
  assert.match(guard, /budget_exceeded|pre\.refuse/);
  const mw = read("middleware.js");
  assert.match(mw, /x-vercea-route/);
  const ledger = read("lib/aiLedger.js");
  assert.doesNotMatch(ledger, /messages\s*:\s*init|init\.body\s*[,}]\s*\}/, "le corps de la requête n'est jamais enregistré");
  assert.match(ledger, /anonymizeAiCalls/);
  assert.match(ledger, /AI_CALL_RETENTION_DAYS = 400/);
  assert.match(read("app/api/admin/ai-costs/route.js"), /requireAdmin/);
});

test("initialisation des compteurs : une promesse partagée, attendue par les appels simultanés", () => {
  const src = fs.readFileSync(new URL("../lib/aiLedger.js", import.meta.url), "utf8");
  assert.ok(src.includes("seeded.set(key, load()") && src.includes("await once(`d:${day}`"), "journalier attendu");
  assert.ok(src.includes("await once(`a:${agencyId}:${month}`"), "mensuel d'agence attendu");
  assert.ok(!/seeded\.add\(/.test(src), "plus de marquage avant la fin de la lecture");
});
