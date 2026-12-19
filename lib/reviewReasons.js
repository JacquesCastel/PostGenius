// Motifs d'une demande de modification (maquette 11) : liste fermée choisie par le validateur, avec son commentaire.
// Le motif est enregistré dans le journal d'audit (meta.reason) : aucun champ de base de données. Module pur, testé avec node seul.

export const REVIEW_REASONS = [
  ["figure", "Chiffre ou source"],
  ["tone", "Ton ou angle"],
  ["format", "Mise en forme"],
  ["other", "Autre"],
];

const CODES = new Set(REVIEW_REASONS.map(([c]) => c));
export const reasonLabel = (code) => REVIEW_REASONS.find(([c]) => c === code)?.[1] ?? null;

// Code valide ou nul (un motif inconnu n'est jamais enregistré)
export const normalizeReason = (v) => (typeof v === "string" && CODES.has(v) ? v : null);

// Décompte par motif des événements « modification demandée » ; `none` = demandes sans motif (avant la mise en service de la liste)
export function countReasons(events) {
  const out = { figure: 0, tone: 0, format: 0, other: 0, none: 0 };
  for (const e of events ?? []) {
    if (e.kind !== "post_changes_requested") continue;
    const r = normalizeReason(e.reason);
    out[r ?? "none"]++;
  }
  return out;
}
