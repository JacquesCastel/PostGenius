# 04 — Anomalies et risques

Audit en lecture seule (code + banc de test local). Aucune correction appliquée. Gravité : **P0** bloquant commercialisation, **P1** à traiter avant ouverture large, **P2** à planifier, **P3** confort.

## Anomalies confirmées

| # | Gravité | Constat | Preuve | Recommandation |
|---|---|---|---|---|
| A1 | **P0** | `POST /api/generate` répond 200 sans session : n'importe qui peut déclencher des appels IA payants, sans limite de débit ni quota. Le code traite l'identifiant utilisateur comme facultatif (`if (userId)`), ce qui ressemble à un mode démonstration voulu, mais aucune limite par IP n'y est associée (contrairement à `/api/chat`, limité à 20 requêtes / 10 min / IP). | Requête sans cookie sur le banc → 200 ; lecture de `app/api/generate/route.js` l. 213-264. | Au minimum une limite de débit par IP et un plafond de taille ; idéalement session obligatoire hors démonstration. Décision à prendre avec vous : l'usage anonyme est-il voulu ? |
| A2 | P1 | Aucune vérification d'adresse e-mail à l'inscription : abus d'essai gratuit (14 j) possible avec des adresses jetables. | Parcours d'inscription. | Lien de confirmation avant activation de l'essai ; limite par IP. |
| A3 | P1 | Pas de plafond IA par utilisateur (limite de débit) sur la génération, alors que le conseiller (`advisorPreflight`), le chat et l'envoi de médias en ont. | Revue des routes IA. | Limite de débit par utilisateur sur les routes de génération et de transcription. |
| A4 | P1 | Agence : quotas « par client » multipliés par 25 clients, d'où un coût pire cas élevé (voir doc 05). | `lib/plans.js`. | Plafond global d'agence, ou alerte de coût. À valider avec vous (touche l'offre). |
| A5 | P1 | `CRON_SECRET` facultatif : si absent, les routes de tâches planifiées ne sont pas protégées par secret. | Revue des routes cron. | Rendre le secret obligatoire en production (échec au démarrage sans lui). |
| A6 | P1 | Pas de suppression de compte en libre-service ni d'export des données (RGPD art. 17 et 20). La suppression existe côté admin (`prisma.user.delete`) et la suppression des données LinkedIn existe. | `app/api/admin/users/[id]`, `linkedin/delete-data`. | Procédure documentée à court terme ; parcours en libre-service ensuite. |
| A7 | P1 | Pages légales avec des emplacements « [À COMPLÉTER…] ». | Pages mentions légales / CGV / confidentialité. | À compléter par vous (identité Wharf SARL, hébergeur, DPO/contact). Texte juridique : validation par un professionnel. |
| A8 | P1 | Limitation de débit en mémoire : valable pour un seul serveur, perdue à chaque redémarrage. | Code de limitation. | Acceptable en mono-instance ; à déplacer en base ou Redis avant de passer à plusieurs instances. |
| A9 | P2 | Aucune politique CSP (Content-Security-Policy). | Aucune occurrence dans `next.config.mjs`, `Caddyfile`, `middleware.js`. | En-tête CSP en mode « report-only » d'abord. |
| A10 | P2 | Session JWT sans révocation. La réinitialisation de mot de passe ouvre une nouvelle session mais n'invalide pas les anciennes. | `reset-password/route.js`. | Version de session stockée en base, incrémentée au changement de mot de passe. |
| A11 | P2 | `npm audit` : 7 vulnérabilités signalées (à qualifier : dépendances de build ou d'exécution). | Voir doc 03. | Mise à jour ciblée après revue. |
| A12 | P2 | Pas de CI : aucun dossier `.github`, les 612 tests ne tournent que manuellement. | `ls .github`. | Workflow minimal (tests + build) sur chaque PR. |
| A13 | P2 | Comportements dépendant de variables d'environnement (EDITORIAL_ENGINE, EDITORIAL_ADVISOR, PERFORMANCE_INSIGHTS…) : l'état réel en production m'est inconnu. | Annexe A. | Documenter l'état de production de chaque drapeau (à fournir par vous). |
| A14 | P2 | Données locales dans `./data` : serveur unique, sauvegardes et restauration décrites dans `DEPLOY.md` mais non testées ici. | `DEPLOY.md` l. 154. | Test de restauration à planifier. |
| A15 | P3 | Hygiène du dépôt : dossier `undefined/`, README obsolète, nom de paquet `linkeepost`. | Dépôt. | Nettoyage sans risque. |
| A16 | P2 | Jeton Instagram/Facebook : aucun renouvellement automatique repéré (pas d'occurrence de refresh dans `lib` ni `app`). | `grep refresh_access_token`. | Vérifier la durée des jetons de page Meta et prévoir une reconnexion guidée. |
| A17 | P3 | Aucun secret en clair trouvé dans le dépôt (recherche de motifs de clés). | `git grep`. | Aucune action. |

## Routes sans garde détectée (25 sur 235)
Contrôle manuel des plus sensibles : les quatre routes `/api/advisor/*` sont protégées (session, accès, limite de débit) via `advisorPreflight` ; `/api/chat` et `/api/repurpose/media` sont limitées en débit ; `/api/instagram/deauthorize` vérifie la signature Meta. Restent à relire une à une : `/api/repurpose/media/[id]/*`, `/api/images/*` (fichiers servis par nom), `/api/analytics-config`. Liste complète : annexe A.

## Risques de conformité

**LinkedIn**
- Les données de prospects (nom, intitulé, texte du commentaire) sont envoyées à l'IA (Anthropic) pour le scoring et la rédaction (`lib/leads.js`). À mentionner dans la politique de confidentialité et à encadrer par un accord de sous-traitance.
- L'engagement automatisé (commentaires, réactions) est le point le plus exposé aux conditions d'utilisation LinkedIn. À vérifier fonction par fonction avant promesse commerciale.
- Les périmètres d'autorisation (scopes) et les produits API approuvés doivent correspondre à ce que le code appelle. Les statistiques et commentaires de profil personnel sont limités par LinkedIn.

**Meta (Instagram / Facebook)** : variables `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `FACEBOOK_REDIRECT_URI` à configurer ; revue d'application nécessaire pour `pages_manage_posts`, `pages_show_list`, `pages_read_engagement`. Sans elle, seuls les testeurs déclarés peuvent se connecter.

**TikTok** : non implémenté. Les publications d'une application non auditée restent privées.

## Hypothèses de cet audit
- L'état de production (drapeaux, base Neon, versions déployées) n'a pas été observé ; seul le banc local l'a été.
- La publication réelle sur LinkedIn et Meta n'est pas testable sur le banc (IA et réseaux simulés ou absents).
