# Validation — leads (notation sans IA) : décision du gérant

**Fonction** : `lead_scoring` (enregistrement des commentateurs de la page entreprise connectée, notation par règles fixes, message d'approche à partir d'un modèle). Voir `docs/phase2/C-validation-leads-sans-ia.md`.

**Décision** : réactivation voulue par le gérant, Jacques Castel (Wharf SARL), le 25 décembre 2026.

**Preuve de conformité : aucune.** Cette décision est prise **sans confirmation écrite de LinkedIn** et sans vérification documentée des produits API approuvés. Le gérant en assume la responsabilité. Les trois points du dossier restent **non confirmés** :
1. Produits API approuvés couvrant la lecture des commentaires de la page et du profil de leurs auteurs : non vérifié.
2. Registre des traitements et politique de confidentialité : à relire.
3. Réponse écrite de LinkedIn (modèle `C-demande-confirmation-linkedin.md`, demande `C-demande-linkedin-leads.md`) : non reçue.

**Risque accepté** : LinkedIn peut restreindre l'application s'il juge la pratique non conforme à ses conditions (API Terms, Restricted Uses of LinkedIn Marketing APIs and Data).

**Ce qui ne change pas** :
- aucune donnée de commentateur n'est transmise à un fournisseur d'IA ;
- conservation : profil et note effacés après 24 h, lead entier après 48 h ;
- les deux autres fonctions à risque (`comment_reply_ai`, `auto_engagement`) restent désactivées ;
- aucun texte public ne promet cette fonction.

**Pour couper de nouveau** : retirer `lead_scoring` du réglage serveur `COMPLIANCE_FEATURES`, puis redéployer ; aucun changement de code n'est nécessaire.

**À faire dès que possible** : envoyer la demande à LinkedIn et archiver sa réponse ici.
