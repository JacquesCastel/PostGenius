// Registre des validations de conformité (chantier C, phase 2). DONNÉES SEULEMENT, versionnées avec le code.
//
// Une fonction à risque (lib/compliance.js) ne peut être réactivée que si ce registre contient une validation COMPLÈTE la concernant,
// en plus du réglage serveur COMPLIANCE_FEATURES. Réactiver n'est donc jamais un simple choix d'administrateur : il faut une
// décision écrite, datée, rattachée à un document, et relue dans l'historique du dépôt.
//
// Entrée attendue (tous les champs obligatoires) :
//   { feature: "lead_scoring", validatedBy: "Nom, fonction", validatedAt: "2026-12-31", reference: "docs/phase2/validations/xxx.md",
//     evidence: "ce qui prouve la conformité (réponse écrite de LinkedIn, produit API approuvé, avis juridique…)" }
//
// État au 2026-12-05 : aucune validation. Les trois fonctions sont donc désactivées.
export const COMPLIANCE_VALIDATIONS = [];
