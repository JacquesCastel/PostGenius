// Page « Pour les agences » (/agences) : fermée (404) tant que SITE_AGENCES=1 n'est pas posé.
// Chaque phrase de la page doit rester vraie : elle décrit l'offre Agence (lib/plans.js, lib/agency.js, lib/approval.js, lib/emailKinds.js).
export const agencesOuvert = (env = process.env) => env?.SITE_AGENCES === "1";
