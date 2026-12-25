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
// État au 2026-12-25 : une seule validation, `lead_scoring`, décidée par le gérant SANS confirmation écrite de LinkedIn (voir le document de référence).
// `comment_reply_ai` et `auto_engagement` restent désactivées. La fonction ne s'active qu'avec le réglage serveur COMPLIANCE_FEATURES=lead_scoring.
export const COMPLIANCE_VALIDATIONS = [
  {
    feature: "lead_scoring",
    validatedBy: "Jacques Castel, gérant de Wharf SARL",
    validatedAt: "2026-12-25",
    reference: "docs/phase2/validations/leads-sans-ia.md",
    evidence: "Décision du gérant, prise sans confirmation écrite de LinkedIn ni vérification documentée des produits API approuvés : risque assumé par le gérant, demande à LinkedIn à envoyer.",
  },
];
