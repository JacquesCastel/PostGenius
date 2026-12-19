import { textHash } from "./textHash.js";
import { can, normalizeRole } from "./orgRoles.js";

// Circuit de validation configurable d'une organisation : fonctions pures, testées dans scripts/review-workflow.test.mjs.
// Un circuit = 1 à 4 étapes dans l'ordre. L'avancement d'un post (draft.reviewFlow) ne garde que les approbations données ; tout le reste se
// calcule. Une approbation ne vaut que pour le texte exact sur lequel elle a été donnée (empreinte) : modifier le texte les annule toutes.

export const MAX_STEPS = 4;
export const STEP_ROLES = { validator: "Validateur ou plus", admin: "Administrateur ou propriétaire", external: "Personne extérieure (lien privé)" };

// Une personne extérieure valide au nom de « ext:<id> » : jamais confondue avec un compte de l'organisation
export const externalActor = (id) => `ext:${id}`;
export const isExternalStep = (step) => step?.role === "external";
export const STEP_MODES = { any: "Une personne suffit", all: "Toutes les personnes désignées" };
export const STEP_CONDITIONS = { always: "Toujours", mentions: "Si le post mentionne une page ou une personne", figures: "Si le post contient un chiffre" };

export const DEFAULT_STEP = { id: "validation", name: "Validation", role: "validator", userIds: [], mode: "any", condition: "always" };

const cut = (v, n) => String(v ?? "").trim().slice(0, n);
const intIn = (v, min, max) => {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : NaN;
};

// Entrée du formulaire (ou valeur lue en base) → circuit propre, ou { error }. La première étape s'applique toujours : un post n'est jamais
// publiable sans au moins une validation.
export function normalizeWorkflow(raw) {
  const list = Array.isArray(raw?.steps) ? raw.steps : null;
  if (!list || list.length < 1) return { error: "Le circuit doit comporter au moins une étape." };
  if (list.length > MAX_STEPS) return { error: `Le circuit comporte ${MAX_STEPS} étapes au plus.` };
  const steps = [];
  const ids = new Set();
  for (let i = 0; i < list.length; i++) {
    const s = list[i] ?? {};
    const name = cut(s.name, 60);
    if (!name) return { error: `L'étape ${i + 1} n'a pas de nom.` };
    const role = Object.prototype.hasOwnProperty.call(STEP_ROLES, s.role) ? s.role : null;
    if (!role) return { error: `Étape « ${name} » : rôle inconnu.` };
    const externalId = role === "external" ? cut(s.externalId, 60) : "";
    if (role === "external" && !externalId) return { error: `Étape « ${name} » : désignez la personne extérieure.` };
    const userIds = role === "external" ? [] : [...new Set((Array.isArray(s.userIds) ? s.userIds : []).map((u) => cut(u, 60)).filter(Boolean))].slice(0, 20);
    const mode = role === "external" ? "any" : Object.prototype.hasOwnProperty.call(STEP_MODES, s.mode) ? s.mode : "any";
    if (mode === "all" && userIds.length === 0) return { error: `Étape « ${name} » : « toutes les personnes » demande de désigner les personnes.` };
    const condition = Object.prototype.hasOwnProperty.call(STEP_CONDITIONS, s.condition) ? s.condition : "always";
    if (i === 0 && condition !== "always") return { error: "La première étape s'applique toujours." };
    let id = cut(s.id, 40).replace(/[^a-z0-9_-]/gi, "") || `etape-${i + 1}`;
    while (ids.has(id)) id += "x";
    ids.add(id);
    const remind = intIn(s.remindAfterHours, 1, 720);
    const escalate = intIn(s.escalateAfterHours, 1, 1440);
    if (Number.isNaN(remind) || Number.isNaN(escalate)) return { error: `Étape « ${name} » : délai invalide (en heures, entre 1 et 720 pour la relance).` };
    if (escalate !== null && remind !== null && escalate <= remind) return { error: `Étape « ${name} » : l'alerte doit venir après la relance.` };
    steps.push({ id, name, role, userIds, mode, condition, ...(externalId ? { externalId } : {}), ...(remind !== null ? { remindAfterHours: remind } : {}), ...(escalate !== null ? { escalateAfterHours: escalate } : {}) });
  }
  return { workflow: { steps } };
}

// Un chiffre : pourcentage, montant, quantité, ou nombre à trois chiffres et plus, hors années (1900 à 2099).
const FIGURE = /\d+(?:[.,\s]\d+)*\s*(?:%|€|\$|k€|M€|euros?|millions?|milliards?)|\b(?!(?:19|20)\d{2}\b)\d{3,}\b|\b\d+\s*(?:clients?|collaborateurs?|salari[ée]s?|personnes?|utilisateurs?)\b/i;
export const hasFigure = (text) => FIGURE.test(String(text ?? ""));
export function hasMention(draft) {
  if (/@\[[^\]]+\]\([^)]*\)/.test(String(draft?.text ?? ""))) return true;
  try {
    const m = typeof draft?.mentions === "string" ? JSON.parse(draft.mentions) : draft?.mentions;
    return Array.isArray(m) && m.length > 0;
  } catch {
    return false;
  }
}

export function stepApplies(step, draft) {
  if (step.condition === "mentions") return hasMention(draft);
  if (step.condition === "figures") return hasFigure(draft?.text);
  return true;
}

// Approbations encore valables : celles données sur le texte actuel
export function validApprovals(draft) {
  const list = Array.isArray(draft?.reviewFlow?.approvals) ? draft.reviewFlow.approvals : [];
  const h = textHash(draft?.text);
  return list.filter((a) => a && a.hash === h && a.step && a.by);
}

function stepSatisfied(step, approvals) {
  const mine = approvals.filter((a) => a.step === step.id);
  if (step.mode === "all") return step.userIds.length > 0 && step.userIds.every((u) => mine.some((a) => a.by === u));
  return mine.length >= 1;
}

// État d'un post face au circuit : étapes qui s'appliquent, étapes satisfaites, étape en cours, circuit terminé ?
export function evaluate(workflow, draft) {
  const approvals = validApprovals(draft);
  const steps = (workflow?.steps ?? []).map((step) => {
    const applies = stepApplies(step, draft);
    return { step, applies, satisfied: applies ? stepSatisfied(step, approvals) : true, approvedBy: approvals.filter((a) => a.step === step.id).map((a) => a.by) };
  });
  const current = steps.find((s) => s.applies && !s.satisfied) ?? null;
  const applicable = steps.filter((s) => s.applies);
  return { steps, current, complete: applicable.length > 0 && !current, index: current ? applicable.indexOf(current) + 1 : applicable.length, total: applicable.length };
}

// Cette personne peut-elle valider cette étape ? Le rôle d'organisation reste exigé même pour une personne désignée (rétrogradée, elle perd le droit).
export function canApproveStep(step, actor, approvals = []) {
  if (!step || !actor?.userId) return false;
  if (isExternalStep(step)) return false; // une étape extérieure ne se valide que par le lien privé de la personne désignée
  const role = normalizeRole(actor.role);
  if (!role || !can(role, "posts.review")) return false;
  if (step.role === "admin" && role !== "owner" && role !== "admin") return false;
  if (step.userIds.length > 0 && !step.userIds.includes(actor.userId)) return false;
  return !approvals.some((a) => a.step === step.id && a.by === actor.userId); // pas deux fois la même étape
}

export function addApproval(draft, step, userId, now = new Date()) {
  const kept = validApprovals(draft);
  return { ...(draft.reviewFlow ?? {}), approvals: [...kept, { step: step.id, by: userId, at: now.toISOString(), hash: textHash(draft.text) }], waitingSince: now.toISOString(), reminded: null, escalated: null };
}

// Relance et alerte : l'étape en cours attend depuis `waitingSince`. Renvoie 'remind' | 'escalate' | null (une seule fois chacune).
export function reminderDue(step, flow, now = new Date()) {
  if (!step || !flow?.waitingSince) return null;
  const hours = (now - new Date(flow.waitingSince)) / 3600000;
  if (step.escalateAfterHours && hours >= step.escalateAfterHours && !flow.escalated) return "escalate";
  if (step.remindAfterHours && hours >= step.remindAfterHours && !flow.reminded) return "remind";
  return null;
}
