import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { normalizeWorkflow, evaluate, canApproveStep, addApproval, validApprovals, reminderDue, hasFigure, hasMention, stepApplies, MAX_STEPS } from "../lib/reviewWorkflowCore.js";
import { isValidated, resetFields, approvalFields } from "../lib/internalReviewCore.js";
import { textHash } from "../lib/textHash.js";
import { isAuditKind } from "../lib/auditKinds.js";

const lire = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const wf2 = normalizeWorkflow({ steps: [{ id: "a", name: "Validation", role: "validator" }, { id: "b", name: "Juridique", role: "admin", condition: "figures" }] }).workflow;

test("circuit : normalisation et refus des circuits invalides", () => {
  assert.equal(wf2.steps.length, 2);
  assert.deepEqual(wf2.steps[0].userIds, []);
  assert.match(normalizeWorkflow({ steps: [] }).error, /au moins une étape/);
  assert.match(normalizeWorkflow({}).error, /au moins une étape/);
  assert.match(normalizeWorkflow({ steps: Array.from({ length: MAX_STEPS + 1 }, (_, i) => ({ name: `E${i}`, role: "validator" })) }).error, /étapes au plus/);
  assert.match(normalizeWorkflow({ steps: [{ name: "", role: "validator" }] }).error, /pas de nom/);
  assert.match(normalizeWorkflow({ steps: [{ name: "A", role: "dieu" }] }).error, /rôle inconnu/);
  assert.match(normalizeWorkflow({ steps: [{ name: "A", role: "validator", mode: "all" }] }).error, /désigner les personnes/);
  assert.match(normalizeWorkflow({ steps: [{ name: "A", role: "validator", condition: "figures" }] }).error, /première étape s'applique toujours/);
  assert.match(normalizeWorkflow({ steps: [{ name: "A", role: "validator", remindAfterHours: 0 }] }).error, /délai invalide/);
  assert.match(normalizeWorkflow({ steps: [{ name: "A", role: "validator", remindAfterHours: 48, escalateAfterHours: 24 }] }).error, /après la relance/);
  const ids = normalizeWorkflow({ steps: [{ id: "x", name: "A", role: "validator" }, { id: "x", name: "B", role: "validator" }] }).workflow.steps.map((s) => s.id);
  assert.equal(new Set(ids).size, 2, "identifiants d'étape uniques");
  // Les valeurs inconnues ne passent pas : condition et mode retombent sur la valeur sûre
  const s = normalizeWorkflow({ steps: [{ name: "A", role: "validator", mode: "n_importe", condition: "rm -rf" }] }).workflow.steps[0];
  assert.equal(s.mode, "any");
  assert.equal(s.condition, "always");
});

test("circuit : conditions (chiffre, mention)", () => {
  assert.equal(hasFigure("Nous avons gagné 40 % de clients en plus"), true);
  assert.equal(hasFigure("CA de 2,5 millions d'euros"), true);
  assert.equal(hasFigure("Nous sommes 120 sur ce projet"), true);
  assert.equal(hasFigure("Rendez-vous en 2026 pour la suite"), false, "une année n'est pas un chiffre");
  assert.equal(hasFigure("Trois leçons apprises cette année"), false);
  assert.equal(hasMention({ text: "Merci @[Acme](urn:li:organization:1) !" }), true);
  assert.equal(hasMention({ text: "sans mention", mentions: "[]" }), false);
  assert.equal(hasMention({ text: "x", mentions: JSON.stringify([{ name: "A", urn: "u" }]) }), true);
  assert.equal(stepApplies({ condition: "figures" }, { text: "10 %" }), true);
});

test("circuit : avancement étape par étape, étape conditionnelle sautée", () => {
  const d = { text: "Un post sans chiffre", reviewFlow: null };
  let ev = evaluate(wf2, d);
  assert.equal(ev.total, 1, "l'étape juridique ne s'applique pas sans chiffre");
  assert.equal(ev.current.step.id, "a");
  const d1 = { ...d, reviewFlow: addApproval(d, wf2.steps[0], "u1") };
  assert.equal(evaluate(wf2, d1).complete, true);
  const dc = { text: "Gain de 40 %", reviewFlow: null };
  assert.equal(evaluate(wf2, dc).total, 2);
  const dc1 = { ...dc, reviewFlow: addApproval(dc, wf2.steps[0], "u1") };
  const e1 = evaluate(wf2, dc1);
  assert.equal(e1.complete, false);
  assert.equal(e1.current.step.id, "b");
  assert.equal(e1.index, 2);
  const dc2 = { ...dc, reviewFlow: addApproval(dc1, wf2.steps[1], "u2") };
  assert.equal(evaluate(wf2, dc2).complete, true);
});

test("circuit : modifier le texte annule toutes les approbations", () => {
  const d = { text: "Gain de 40 %", reviewFlow: null };
  const f1 = addApproval(d, wf2.steps[0], "u1");
  const f2 = addApproval({ ...d, reviewFlow: f1 }, wf2.steps[1], "u2");
  const done = { ...d, reviewFlow: f2 };
  assert.equal(evaluate(wf2, done).complete, true);
  assert.equal(validApprovals({ ...done, text: "Gain de 41 %" }).length, 0);
  assert.equal(evaluate(wf2, { ...done, text: "Gain de 41 %" }).complete, false);
  assert.equal(isValidated(done, wf2), true);
  assert.equal(isValidated({ ...done, text: "Gain de 41 %" }, wf2), false);
});

test("circuit : une approbation d'une étape ne vaut pas pour une autre, ni deux fois la même", () => {
  const d = { text: "Gain de 40 %", reviewFlow: null };
  const withB = { ...d, reviewFlow: addApproval(d, wf2.steps[1], "u2") }; // approbation de l'étape B sans A
  assert.equal(evaluate(wf2, withB).complete, false);
  assert.equal(evaluate(wf2, withB).current.step.id, "a");
  const ap = validApprovals({ ...d, reviewFlow: addApproval(d, wf2.steps[0], "u1") });
  assert.equal(canApproveStep(wf2.steps[0], { userId: "u1", role: "validator" }, ap), false, "pas deux fois");
  assert.equal(canApproveStep(wf2.steps[0], { userId: "u3", role: "validator" }, ap), true);
});

test("circuit : qui peut valider une étape", () => {
  const [v, a] = wf2.steps;
  assert.ok(canApproveStep(v, { userId: "x", role: "validator" }));
  assert.ok(canApproveStep(v, { userId: "x", role: "admin" }) && canApproveStep(v, { userId: "x", role: "owner" }));
  assert.ok(!canApproveStep(v, { userId: "x", role: "editor" }) && !canApproveStep(v, { userId: "x", role: "reader" }) && !canApproveStep(v, { userId: "x", role: "member" }));
  assert.ok(!canApproveStep(a, { userId: "x", role: "validator" }), "étape administrateur : pas un validateur");
  assert.ok(canApproveStep(a, { userId: "x", role: "admin" }));
  const named = { ...v, userIds: ["u1", "u2"], mode: "all" };
  assert.ok(canApproveStep(named, { userId: "u1", role: "validator" }));
  assert.ok(!canApproveStep(named, { userId: "u9", role: "owner" }), "personnes désignées : elles seules");
  assert.ok(!canApproveStep(named, { userId: "u1", role: "editor" }), "désignée mais rétrogradée : plus de droit");
  assert.ok(!canApproveStep(null, { userId: "x", role: "owner" }) && !canApproveStep(v, null));
});

test("circuit : « toutes les personnes désignées »", () => {
  const all = normalizeWorkflow({ steps: [{ id: "s", name: "Comité", role: "validator", userIds: ["u1", "u2"], mode: "all" }] }).workflow;
  const d = { text: "Post", reviewFlow: null };
  const f1 = addApproval(d, all.steps[0], "u1");
  assert.equal(evaluate(all, { ...d, reviewFlow: f1 }).complete, false);
  const f2 = addApproval({ ...d, reviewFlow: f1 }, all.steps[0], "u2");
  assert.equal(evaluate(all, { ...d, reviewFlow: f2 }).complete, true);
});

test("circuit : un circuit n'est jamais validé sans approbation, le client final garde sa voie", () => {
  assert.equal(isValidated({ text: "x" }, wf2), false);
  assert.equal(isValidated({ text: "x", reviewState: "approved", reviewedTextHash: textHash("x") }, wf2), false, "la validation simple ne vaut pas pour un circuit");
  assert.equal(isValidated({ text: "x", clientApprovedAt: new Date() }, wf2), true);
  assert.equal(isValidated({ text: "x", ...approvalFields({ text: "x" }, "u") }), true, "sans circuit : validation simple inchangée");
  assert.equal("reviewFlow" in resetFields(), false, "reviewFlow se vide avec Prisma.DbNull, pas avec null");
});

test("relances : une relance puis une alerte, une seule fois chacune", () => {
  const step = { remindAfterHours: 24, escalateAfterHours: 48 };
  const t0 = new Date("2026-12-19T08:00:00Z");
  const at = (h) => new Date(t0.getTime() + h * 3600000);
  const flow = { waitingSince: t0.toISOString() };
  assert.equal(reminderDue(step, flow, at(10)), null);
  assert.equal(reminderDue(step, flow, at(25)), "remind");
  assert.equal(reminderDue(step, { ...flow, reminded: "x" }, at(30)), null);
  assert.equal(reminderDue(step, { ...flow, reminded: "x" }, at(50)), "escalate");
  assert.equal(reminderDue(step, { ...flow, reminded: "x", escalated: "y" }, at(99)), null);
  assert.equal(reminderDue({}, flow, at(999)), null, "sans délai configuré : jamais");
  assert.equal(reminderDue(step, {}, at(999)), null);
});

test("câblage : schéma additif, route de validation par étape, réglage, relances, planificateur", () => {
  const schema = lire("prisma/schema.prisma");
  assert.match(schema, /reviewWorkflow Json\?/);
  assert.match(schema, /reviewFlow\s+Json\?/);
  const r = lire("app/api/agency/posts/[id]/review/route.js");
  assert.match(r, /evaluate\(rule\.workflow, draft\)/);
  assert.match(r, /canApproveStep\(step, actor, validApprovals\(draft\)\)/);
  assert.match(r, /Prisma|clearFlowDb/);
  assert.doesNotMatch(r, /reviewFlow: null/, "une colonne JSON se vide avec Prisma.DbNull");
  const s = lire("app/api/agency/review-settings/route.js");
  assert.match(s, /Prisma\.DbNull/);
  assert.match(s, /can\(auth\.role, "review\.configure"\)[\s\S]*403/);
  assert.match(s, /n'est pas membre de l'organisation ou ne peut pas valider/);
  assert.match(lire("lib/internalReview.js"), /Prisma\.DbNull/);
  assert.match(lire("lib/scheduler.js"), /runReviewReminders\(\)/);
  assert.match(lire("lib/scheduler.js"), /isValidated\(draft, requiredCache\.get\(draft\.userId\)\.workflow\)/);
  assert.match(lire("app/api/agency/posts/[id]/route.js"), /use_review_route/);
  assert.match(lire("app/api/drafts/[id]/route.js"), /isValidated\(\{ \.\.\.current, text: newText \}, rule\.workflow\)/);
  assert.ok(isAuditKind("review_workflow_changed"));
});
