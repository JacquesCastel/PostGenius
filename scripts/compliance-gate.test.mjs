import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { complianceGate, featureEnabled, featureStatus, validationFor, RISK_FEATURES } from "../lib/compliance.js";
import { COMPLIANCE_VALIDATIONS } from "../lib/complianceRegistry.js";

const OK = { feature: "lead_scoring", validatedBy: "Nom, gérant", validatedAt: "2027-01-10", reference: "docs/phase2/validations/x.md", evidence: "Réponse écrite de LinkedIn du 2027-01-09" };

test("le registre livré ne valide que lead_scoring (décision du gérant, 25 décembre 2026) : les deux autres restent désactivées", () => {
  assert.deepEqual(COMPLIANCE_VALIDATIONS.map((v) => v.feature), ["lead_scoring"]);
  for (const id of Object.keys(RISK_FEATURES)) assert.equal(featureEnabled(id, { COMPLIANCE_FEATURES: id }), id === "lead_scoring", id);
  assert.equal(featureEnabled("lead_scoring", {}), false, "sans le réglage serveur, rien n'est actif");
});

test("routes gardées : 403 feature_disabled par défaut", () => {
  for (const [m, p, f] of [["POST", "/api/leads/score", "lead_scoring"], ["POST", "/api/leads/abc123/approach", "lead_scoring"], ["POST", "/api/linkedin/comments/suggest", "comment_reply_ai"], ["POST", "/api/linkedin/engage", "auto_engagement"]]) {
    const g = complianceGate(p, m, {});
    assert.equal(g?.status, 403, p);
    assert.equal(g.body.code, "feature_disabled");
    assert.equal(g.body.feature, f);
  }
});

test("routes non concernées : jamais bloquées", () => {
  for (const [m, p] of [["POST", "/api/generate"], ["GET", "/api/linkedin/engage"], ["POST", "/api/linkedin/comments"], ["GET", "/api/leads"], ["POST", "/api/leads"], ["PUT", "/api/leads/icp"], ["POST", "/api/drafts"]]) assert.equal(complianceGate(p, m, {}), null, `${m} ${p}`);
});

test("le réglage serveur seul ne suffit pas (registre vide)", () => {
  assert.equal(complianceGate("/api/leads/score", "POST", { COMPLIANCE_FEATURES: "lead_scoring" }, [])?.status, 403);
});

test("la validation seule ne suffit pas", () => {
  assert.equal(complianceGate("/api/leads/score", "POST", {}, [OK])?.status, 403);
});

test("validation complète + réglage serveur : la fonction s'ouvre, les autres restent fermées", () => {
  const env = { COMPLIANCE_FEATURES: "lead_scoring" };
  assert.equal(complianceGate("/api/leads/score", "POST", env, [OK]), null);
  assert.equal(featureEnabled("lead_scoring", env, [OK]), true);
  assert.equal(complianceGate("/api/linkedin/engage", "POST", env, [OK])?.status, 403);
});

test("une validation incomplète ou datée n'importe comment est refusée", () => {
  for (const k of Object.keys(OK)) assert.equal(validationFor("lead_scoring", [{ ...OK, [k]: "" }]), null, k);
  assert.equal(validationFor("lead_scoring", [{ ...OK, validatedAt: "demain" }]), null);
  assert.equal(validationFor("lead_scoring", [{ ...OK, feature: "autre" }]), null);
});

test("identifiant inconnu dans le réglage : sans effet", () => {
  assert.equal(featureEnabled("inconnu", { COMPLIANCE_FEATURES: "inconnu" }, [{ ...OK, feature: "inconnu" }]), false);
  assert.equal(featureStatus("lead_scoring", {}).enabled, false);
});

test("le middleware applique la porte et la capture de leads est coupée", () => {
  assert.match(readFileSync(new URL("../middleware.js", import.meta.url), "utf8"), /complianceGate\(pathname, req\.method\)/);
  assert.match(readFileSync(new URL("../lib/leads.js", import.meta.url), "utf8"), /export async function captureLeads[^\n]*\n[^\n]*\n\s*if \(!featureEnabled\("lead_scoring"\)\) return 0;/);
});
