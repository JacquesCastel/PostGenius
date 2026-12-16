# Dossier de validation — leads (notation sans IA)

**Statut : à valider par écrit par le gérant (Wharf SARL). Rien n'est activé tant que cette validation n'est pas inscrite dans `lib/complianceRegistry.js` ET que `COMPLIANCE_FEATURES=lead_scoring` n'est pas réglé sur le serveur.**

## Ce que fait la fonction
- Les auteurs de commentaires reçus sur la page entreprise connectée sont enregistrés comme « leads » (nom, poste si LinkedIn le fournit, texte du commentaire, adresse du post).
- Chaque lead est noté (excellent / bon / moyen / faible) par des **règles fixes dans le code** (`lib/leadsRules.js`) : mots des critères de l'utilisateur retrouvés dans le poste et l'entreprise, signal dans le commentaire (question, besoin, demande de contact).
- Un message d'approche est proposé à partir d'un **modèle fixe** ; l'utilisateur le relit, le copie et l'envoie lui-même. Vercéa n'envoie aucun message.

## Ce que la fonction ne fait pas
- Aucune donnée d'une personne tierce n'est transmise à un fournisseur d'IA (ni Anthropic, ni OpenAI) pour la note ou le message.
- Aucune réponse automatique, aucun engagement automatique, aucun export des données reçues de LinkedIn.

## Conservation
- Profil du commentateur et note : effacés après 24 h. Commentaire (lead entier) : effacé après 48 h (`purgeExpiredLeads`). Les contacts saisis à la main ne sont pas touchés.

## Points à confirmer avant d'activer
1. Les produits API approuvés sur l'application LinkedIn couvrent la lecture des commentaires de la page et du profil de leurs auteurs (portail développeur, onglet « Produits »).
2. Le registre des traitements (`C-registre-traitements.md`) et la politique de confidentialité (mise à jour dans cette version) sont conformes.
3. Réponse écrite de LinkedIn si un doute subsiste (modèle : `C-demande-confirmation-linkedin.md`).

## Décision
Validé par : ____________  Fonction : ____________  Date : ____________
Preuve conservée dans : `docs/phase2/validations/leads-sans-ia.md` (à créer au moment de la validation).
