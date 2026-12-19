import { normalizeWorkflow } from "./reviewWorkflowCore.js";

// Circuit de validation PAR COMPTE (page ou voix) : Agency.reviewCircuits = { [accountId]: { required?: boolean, steps?: [...] } }.
// Un compte absent de la table suit le circuit par défaut de l'organisation. `required: false` dispense ce compte de validation ;
// `steps` lui donne son propre circuit. Fonctions pures (testables sans base).

export const MAX_CIRCUIT_ACCOUNTS = 200;

// Valeur lue en base (ou reçue) → table propre. Les entrées illisibles sont ignorées : elles retombent sur le circuit par défaut.
export function normalizeCircuits(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [accountId, entry] of Object.entries(raw).slice(0, MAX_CIRCUIT_ACCOUNTS)) {
    if (!accountId || !entry || typeof entry !== "object") continue;
    const item = {};
    if (typeof entry.required === "boolean") item.required = entry.required;
    if (entry.steps) {
      const n = normalizeWorkflow(entry);
      if (n.workflow) item.steps = n.workflow.steps;
    }
    if (Object.keys(item).length) out[accountId] = item;
  }
  return out;
}

// Règle qui s'applique à un compte : { required, workflow }. `base` = règle par défaut de l'organisation.
export function ruleForAccount(base, accountId) {
  const own = base?.circuits?.[accountId];
  const required = typeof own?.required === "boolean" ? own.required : Boolean(base?.required);
  const workflow = own?.steps ? { steps: own.steps } : base?.workflow ?? null;
  return { required, workflow };
}

// Ajoute, remplace ou retire (entry nul) l'entrée d'un compte ; renvoie la nouvelle table (Json prêt à enregistrer) ou { error }.
export function withCircuit(current, accountId, entry) {
  const table = { ...normalizeCircuits(current) };
  if (!accountId) return { error: "Compte manquant." };
  if (entry === null) delete table[accountId];
  else {
    const one = normalizeCircuits({ [accountId]: entry })[accountId];
    if (!one) return { error: "Circuit illisible : indiquez au moins une étape, ou « required »." };
    if (entry.steps && !one.steps) return { error: normalizeWorkflow(entry).error ?? "Circuit illisible." };
    table[accountId] = one;
  }
  if (Object.keys(table).length > MAX_CIRCUIT_ACCOUNTS) return { error: "Trop de circuits particuliers." };
  return { circuits: table };
}
