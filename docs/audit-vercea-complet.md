# Audit Vercéa — dossier complet (à transmettre)

# Vercéa — Audit de préparation à la commercialisation : synthèse

Date : 2026-12-05. Audit en **lecture seule** : aucun code produit modifié, rien déployé, aucune offre, aucun tarif ni positionnement touché. Seuls des documents ont été ajoutés dans `docs/audit-commercialisation/`.

## Verdict
Le produit est fonctionnellement riche et techniquement sain (612 tests, 0 échec, build OK, isolation des clients cohérente, aucun secret dans le dépôt). Il n'est **pas prêt pour une ouverture publique** tant que les points P0 et P1 ci-dessous ne sont pas levés. Il peut en revanche accueillir des bêta-testeurs invités.

## Points bloquants
1. **`/api/generate` est utilisable sans compte et sans limite** (P0, A1). Le code le prévoit (identifiant utilisateur facultatif) : c'est peut-être un mode démonstration voulu, mais sans limite par IP le coût IA est non borné. Décision attendue de votre part.
2. Inscription sans confirmation d'e-mail, donc abus possible de l'essai gratuit (A2).
3. Pas de limite de débit IA par utilisateur sur la génération (A3).
4. `CRON_SECRET` facultatif (A5).
5. Pages légales encore à compléter et pas d'export ni de suppression de compte en libre-service (A6, A7).
6. Conformité LinkedIn (engagement automatisé, données de prospects envoyées à l'IA) et approbation Meta à obtenir avant toute promesse commerciale.

## Écarts site / produit
Le site ne mentionne ni Instagram, ni Facebook, ni le suivi des concurrents, qui existent. Aucune promesse du site relue n'est contredite par le code. Comparaison partielle (doc 07).

## Coûts
Marge brute IA confortable pour Essentiel et Pro, correcte pour Agence en usage médian. Le pire cas Agence (25 clients aux quotas maximaux) dépasse largement le prix, et la route ouverte est le principal risque financier (doc 05, estimations à recaler sur la facturation réelle).

## Livrables
| Doc | Contenu |
|---|---|
| [01](01-cartographie-fonctionnelle.md) | Cartographie fonctionnelle |
| [02](02-matrice-maturite.md) | Matrice de maturité |
| [03](03-rapport-de-tests.md) | Rapport de tests |
| [04](04-anomalies-et-risques.md) | Anomalies et risques |
| [05](05-couts-exploitation.md) | Coûts d'exploitation |
| [06](06-parcours-utilisateurs.md) | Parcours utilisateurs |
| [07](07-ecarts-site-vs-produit.md) | Écarts site / produit |
| [08](08-backlog-stabilisation.md) | Backlog de stabilisation |
| [Annexe A](annexe-A-inventaire-technique.md) | Inventaire technique généré |

## Méthode et limites
Lecture du code, exécution de la suite de tests, build, banc local avec base Postgres et IA simulée, recherche de secrets, inventaire automatique des routes.
Non vérifié : production (drapeaux, base, versions), publications réelles LinkedIn et Meta, appels IA réels, restauration de sauvegarde, test d'intrusion, tarification fournisseurs à jour.

## Journal des décisions et hypothèses
- D1 : aucune correction appliquée, conformément à la contrainte (pas de modification sans autorisation).
- D2 : la route `/api/generate` est signalée P0 par prudence, sans présumer que l'usage anonyme est une erreur.
- H1 : les tarifs fournisseurs et les profils d'usage du doc 05 sont des hypothèses.
- H2 : le site relu correspond à la version déployée.
- H3 : la colonne « garde » de l'annexe A est détectée par motifs : c'est un point de départ, pas une preuve de sécurité.
- H4 : #489 et #490 sont fusionnés mais, à ma connaissance, pas encore déployés.
- Question en suspens : le marketing peut-il confirmer que l'usage anonyme de la génération est voulu ?


---

# 01 — Cartographie fonctionnelle

Vue d'ensemble par domaine. Le détail exhaustif (235 routes API, 30 pages, 61 modèles de données, 93 variables d'environnement) est dans l'[annexe A](annexe-A-inventaire-technique.md), générée depuis le code. La maturité de chaque fonction est dans le [doc 02](02-matrice-maturite.md).

## Socle technique
Next.js 15 (App Router), React 19, Prisma sur Postgres (Neon en production), Docker et Caddy sur Hetzner (`/opt/postgenius`, `./deploy.sh`). Fichiers utilisateur dans `./data` (serveur unique). Pas de dossier de migrations : le schéma est appliqué par `db push` au déploiement.

## Domaines fonctionnels
| Domaine | Contenu | Code principal |
|---|---|---|
| Comptes et accès | Inscription, connexion, session JWT, réinitialisation, essai 14 jours, plans, passerelle d'accès | `lib/session.js`, `lib/plans.js`, `lib/gating.js`, `lib/access.js` |
| Rédaction | Génération de posts, humeurs, langues, exemples de style, vérification des chiffres, retouche conversationnelle | `app/api/generate`, `lib/languages.js`, `lib/styleCorpus.js`, `lib/figureCheck.js` |
| Connaissances et mémoire | Sources, notes vocales, médias (transcription), mémoire des posts, contextes et moments | `lib/knowledge.js`, `lib/postMemory.js`, `lib/contexts.js`, `lib/moments.js` |
| Éditorial avancé | Piliers, cadence, recommandations, apprentissage, apprentissage par statistiques, discussion avec le coach | `lib/editorial/*` |
| Publication LinkedIn | Brouillons, programmation, planificateur, publication, suppression des données | `lib/scheduler.js`, `app/api/drafts`, `app/api/linkedin/*` |
| Autres réseaux | Instagram et Facebook : connexion, texte adapté par IA, publication avec le post LinkedIn, statistiques | `lib/networks.js`, `lib/networkPublish.js`, `lib/networkStats.js`, `lib/publish-facebook.js` |
| Calendrier et créneaux | Vue mois et semaine, meilleurs créneaux à la programmation | `lib/bestSlot.js`, `app/app/page.js` |
| Mesure et rapports | Statistiques par post, bilans mensuels (personnel, équipe agence, client), rapports réseaux | `lib/reports/*`, `lib/personalMonthlyReport.js`, `lib/agencyMonthlyDigest.js` |
| Veille et prospects | Suivi manuel de concurrents, leads issus des commentaires de page, scoring | `lib/competitors.js`, `lib/leads.js` |
| Agence | Équipe, clients isolés, utilisateur effectif, validation client, support en lecture seule | `lib/agency*.js`, `middleware.js` |
| Communication | E-mails transactionnels et d'engagement (28 types), notifications internes personnelles | `lib/engagementEmails.js`, `lib/emailKinds.js`, `lib/ownNotify.js` |
| Administration | Tableau de bord, invitations, e-mails, articles, drapeaux de fonctionnalités, santé | `app/api/admin/*` (29 routes) |
| Site public | Pages produit, tarifs, blog, démonstration éditoriale, légales | `app/*/page.js` |
| Outils externes | Serveur MCP pour créer des brouillons et lire profil, résultats, planning | connecteur « LinkeePOst » |

## Tâches planifiées (scheduler)
Publication des posts programmés, capture des statistiques LinkedIn et Instagram/Facebook (toutes les 3 h, avec règle de reprise), tâches d'engagement par e-mail (quota, onboarding, digest, rappels, rapports, rapports d'agence, bilans personnels).

## Drapeaux serveur qui changent le comportement
`EDITORIAL_ENGINE` (B / B2 / B2b), `EDITORIAL_ADVISOR=1` (mode admin tous / comptes / off), `PERFORMANCE_INSIGHTS` (+ `_ACCOUNTS`), `ACCESS_MODE` (« open »). Leur état en production n'a pas été observé.

## Intégrations externes
LinkedIn (OAuth, publication, statistiques, commentaires de page), Meta Graph v21.0 (Facebook, Instagram), Anthropic (texte), OpenAI (images, transcription), Stripe (paiement ; si la clé est absente, aucun accès n'est bloqué), e-mail transactionnel.


---

# 02 — Matrice de maturité des fonctionnalités

Légende : **Opérationnel** (code complet, testé, parcours vérifié sur le banc), **Partiel** (fonctionne mais avec limites ou dépendances externes non vérifiées), **Expérimental** (derrière un drapeau serveur ou sans validation en production), **Non implémenté**.

Limite de méthode : les publications réelles (LinkedIn, Meta) et les appels IA réels n'ont pas pu être exécutés sur le banc (IA simulée, réseaux non joignables). « Opérationnel » signifie donc « code et tests verts, parcours vérifié avec simulation ».

| Domaine | Fonction | Maturité | Éléments de preuve / réserves |
|---|---|---|---|
| Compte | Inscription, connexion, réinitialisation de mot de passe | Opérationnel | Parcours rejoué. Pas de vérification d'e-mail (A2). |
| Compte | Suppression de compte, export des données | Partiel | Suppression par l'admin et suppression des données LinkedIn seulement (A6). |
| Plans | Essai 14 j, Essentiel / Pro / Agence, quotas | Opérationnel | `lib/plans.js`, tests. Accès ouvert (`ACCESS_MODE=open`). |
| Génération | Génération de posts, mémoire éditoriale, sources | Opérationnel | Moteur éditorial sélectionné par drapeau (EDITORIAL_ENGINE) : variante active en production à confirmer (A13). |
| Génération | Route `/api/generate` | **Défaillant** | Accessible sans authentification (A1). |
| Connaissances | Sources, voix, médias, transcription | Opérationnel | Plafonds par plan. Transcription réelle non testée. |
| Copilote / conseils | Conseiller éditorial | Expérimental | Actif seulement avec EDITORIAL_ADVISOR=1 et mode admin (tous / comptes / off). |
| Performance | Analyses de performance | Expérimental | Drapeaux PERFORMANCE_INSIGHTS(+_ACCOUNTS). |
| Publication | Programmation et publication LinkedIn | Opérationnel (sous réserve) | Planificateur testé ; publication réelle non rejouée. |
| Publication | Instagram / Facebook (texte adapté par IA) | Partiel | Livré en #490, non déployé à ma connaissance ; revue Meta requise. Pas de carrousel ni de Reels. |
| Publication | TikTok | Non implémenté | Décision stratégique : en dernier. |
| Calendrier | Vue mois et semaine, meilleurs créneaux | Opérationnel | Livré en #489 ; rendu non vérifié visuellement par un utilisateur non administrateur. |
| Notifications | Boîte de réception personnelle | Opérationnel | #489, purge à 60 jours. |
| Campagnes | Campagnes (plan Pro et plus) | Partiel | Présentes dans le code et les plans ; couverture de test à compléter. |
| Veille | Concurrents : suivi manuel | Opérationnel | #488, tests. Pas de suivi automatique. |
| Prospects | Leads, scoring, rédaction de réponses | Partiel | Dépend des droits LinkedIn sur les commentaires de page ; conformité à vérifier (voir doc 04). |
| Rapports | Bilan mensuel personnel, équipe agence, rapport client enrichi | Opérationnel | #487, tâches planifiées d'e-mail. |
| Rapports | Statistiques Instagram / Facebook | Partiel | #490 ; captures toutes les 3 h ; dépend de l'approbation Meta. |
| Agence | Multi-clients, équipe, validation client, lecture seule du support | Opérationnel | Isolation par `userId` / `agencyId`, garde sur les routes (annexe A). |
| Administration | Super admin, e-mails, drapeaux | Opérationnel | Garde admin sur les routes concernées. |
| Sécurité | Authentification des routes | Partiel | 235 routes ; une route critique ouverte (A1), reste à revoir avec la liste de l'annexe A. |
| Exploitation | Déploiement, sauvegardes | Partiel | `deploy.sh` et `DEPLOY.md` ; restauration non rejouée (A14), pas de CI (A12). |

## Synthèse
- Cœur LinkedIn (rédiger, programmer, mesurer) : prêt sous réserve de A1 et de la conformité d'engagement.
- Multi-réseaux : bon socle, à déployer et faire approuver chez Meta avant promesse commerciale.
- Copilote et analyses de performance : à ne promettre que si les drapeaux sont actifs en production.


---

# 03 — Rapport de tests

## Environnement
Banc local : Postgres 16 sur 127.0.0.1:5433, application sur le port 3100 (`next start`), IA simulée (stub Anthropic). Aucun test contre la production.

## Résultats
| Contrôle | Résultat |
|---|---|
| Suite `node --test scripts/*.test.mjs` | 612 tests : 607 réussis, 5 ignorés, 0 en échec |
| Test instable | n° 257, réussit à la relance (pré-existant) |
| Compilation `next build` | OK |
| `npm audit` | 7 vulnérabilités signalées, à qualifier (A11) |
| Parcours API sur le banc | Inscription, connexion, génération, brouillon, programmation, rapports : conformes |
| Appel `/api/generate` sans session | **200** (A1, bloquant) |
| Recherche de secrets dans le dépôt | Aucun trouvé |

## Non testé (et pourquoi)
- Publication réelle LinkedIn, Instagram, Facebook : pas d'accès aux comptes ni aux API depuis le banc.
- Appels IA, transcription et génération d'images réels : simulés.
- Rendu visuel du calendrier et de la cloche pour un utilisateur non administrateur : le compte du banc est super administrateur.
- Restauration de sauvegarde, charge, et état des drapeaux en production.

## Remarques
- Les tests sont surtout unitaires et par assertion sur le code source ; il n'y a pas de test de bout en bout automatisé ni de CI (A12).
- Les tests Node ne peuvent pas importer de modules relatifs sans extension : certains tests vérifient donc le code source plutôt que le comportement.


---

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


---

# 05 — Estimation des coûts d'exploitation

Estimation de **ordre de grandeur**, fondée sur des hypothèses explicites. À recaler avec la facturation réelle (Anthropic, OpenAI, Hetzner, Neon) : je n'y ai pas accès.

## Hypothèses de tarification (à vérifier)
- Texte Sonnet : environ 3 $ / 15 $ par million de tokens (entrée / sortie).
- Texte Haiku : environ 1 $ / 5 $ par million de tokens.
- Image générée : 0,04 à 0,08 $ pièce.
- Transcription : environ 0,003 $ par minute.
- Hors IA : serveur Hetzner, base Neon, e-mails transactionnels. Montants fixes à renseigner (non observés).

## Coût unitaire par fonction (estimé)
| Fonction | Coût estimé par usage | Remarque |
|---|---|---|
| Génération d'un post | 0,01 à 0,03 $ | Contexte (connaissances, mémoire éditoriale) plus sortie courte. |
| Adaptation Instagram/Facebook | 0,005 à 0,01 $ par réseau | Ajoutée à chaque post adapté. |
| Image | 0,04 à 0,08 $ | Plan Essentiel : 0 image. |
| Transcription vocale / média | 0,003 $/min | Plafonds de minutes par plan. |
| Scoring de prospects | 0,002 à 0,005 $ par fiche | Lots limités (`MAX_SCORE_BATCH`). |
| Conseils, copilote, bilans | 0,02 à 0,05 $ par appel/rapport | Les bilans mensuels tournent une fois par mois et par utilisateur. |

## Coût mensuel par profil (hypothèse d'usage médian, hors infrastructure)
| Profil | Hypothèse d'usage | Coût IA estimé | Prix | Marge brute IA |
|---|---|---|---|---|
| Essentiel (19 €) | 15 posts, 10 min de voix | environ 0,5 à 1 € | 19 € | très confortable |
| Pro (49 €) | 30 posts, 20 images, 30 min média | environ 3 à 5 € | 49 € | confortable |
| Agence (129 €) | 10 clients, 30 posts chacun, 10 images chacun | environ 20 à 40 € | 129 € | correcte |

## Pire cas (si les quotas sont consommés à fond)
- Pro : 50 images (≈ 2,5 à 4 $) plus transcriptions plafonnées plus posts illimités : quelques dizaines d'euros seulement en cas d'abus de posts illimités, d'où la nécessité d'une limite de débit (anomalie A3).
- Agence : 25 clients × (100 images + 300 min de média + 100 sources) donne un pire cas théorique de plusieurs centaines d'euros par mois, très supérieur au prix de 129 €. Peu probable en usage réel, mais non plafonné (anomalie A4).
- Essai de 14 jours sans vérification d'e-mail : coût d'acquisition d'abus à surveiller (A2).
- **`/api/generate` ouverte (A1) : coût non borné.** C'est le risque financier principal.

## Recommandations
1. Corriger A1 et A3 avant toute communication publique.
2. Suivre le coût IA réel par utilisateur (le journal d'usage existant peut servir de base ; à vérifier).
3. Valider avec vous, sans rien modifier d'ici là, si un plafond global Agence est acceptable.


---

# 06 — Parcours utilisateurs

## Parcours individuel
1. **Inscription** (e-mail, mot de passe) : essai de 14 jours. *Point faible : pas de confirmation d'e-mail (A2).*
2. **Onboarding** : profil, activité, expertises ; e-mails d'accompagnement automatiques.
3. **Connexion LinkedIn** : OAuth ; sans elle, rédaction possible mais pas de publication ni de mesure.
4. **Connaissances** : ajout de sources, de notes vocales, de médias (plafonds selon le plan).
5. **Génération** : propositions de posts avec mémoire éditoriale, éventuellement adaptées Instagram / Facebook.
6. **Programmation / publication** : meilleurs créneaux, calendrier mois ou semaine ; publication par le planificateur.
7. **Résultats** : statistiques par post, conseils, bilan mensuel personnel par e-mail.
8. **Fin d'essai / abonnement** : quotas par plan, rappels de quota.
9. **Sortie** : suppression des données LinkedIn en libre-service ; suppression de compte via l'administration (A6).

## Parcours agence
1. Création de l'agence, ajout de membres (jusqu'à 5) et de clients (jusqu'à 25, chacun un compte isolé).
2. Travail au nom d'un client (utilisateur effectif) ; le support n'a qu'un accès en lecture seule.
3. Validation par le client via lien de commentaire / approbation.
4. Vue « Tous mes clients », rapport client enrichi, synthèse mensuelle d'équipe.

## Ruptures constatées
- Connexion LinkedIn expirée ou refusée : le parcours dépend de messages d'erreur à vérifier en conditions réelles.
- Meta non approuvé : seule la connexion de testeurs fonctionne (voir doc 04).
- Aucun parcours de réactivation après suppression ou perte de jeton Meta (A16).


---

# 07 — Écarts entre le site commercial et le produit

Périmètre relu : pages `fonctionnalites`, `agences`, `produit`, `tarifs`. **Cette comparaison est partielle** : elle porte sur les allégations principales, pas sur chaque phrase. Aucune modification du site ni de l'offre n'a été faite.

| Sujet | Site | Produit | Écart / action |
|---|---|---|---|
| Instagram, Facebook | Aucune mention (recherche confirmée dans les 4 pages) | Publication et statistiques livrées (#490) | Le site sous-vend. À arbitrer par le marketing, après déploiement et approbation Meta. |
| TikTok | Absent | Non implémenté | Rien à corriger. Ne pas l'annoncer. |
| Suivi des concurrents | Aucune mention | Suivi manuel (#488) | Le site sous-vend. Attention : ce n'est pas une veille automatique. |
| Posts « illimités » (Pro, Agence) | Annoncés | Aucune limite de volume dans `lib/plans.js` ; pas de limite de débit (A3) | Conforme au code, mais prévoir une clause d'usage raisonnable. |
| Plan Pro : veille, campagnes, scoring | Annoncés | Présents dans les plans ; maturité « partielle » pour campagnes et prospects | À vérifier avec un jeu de données réel avant de les mettre en avant. |
| Isolation des clients (agences) | Mise en avant | Isolation par `userId` / `agencyId` constatée à la lecture | Cohérent. Test d'intrusion non réalisé. |
| Conseils et analyses de performance | Mis en avant | Derrière des drapeaux serveur | Vérifier qu'ils sont actifs en production avant de les promettre (A13). |
| Hébergement et lieu de stockage des données | Vérification non terminée | Serveur Hetzner, base Neon (région non vérifiée) | À contrôler avant toute mention « données en Europe ». |
| Conformité RGPD | Pages légales à compléter (A7) | Pas d'export ni de suppression en libre-service (A6) | Ne pas affirmer une conformité complète à ce stade. |
| Tarifs | 19 / 49 / 129 € ; annuel = 9 mois payés | Conforme à `lib/plans.js` pour les prix et quotas relus | Tableau comparatif des pages à relire ligne à ligne. |

## Décision et hypothèses
- Aucune correction du site sans votre validation (contrainte de la mission).
- Hypothèse : les pages relues reflètent la version déployée du site.


---

# 08 — Backlog de stabilisation priorisé

Rien ici n'est du développement de fonctionnalité : ce sont des corrections, de la documentation et des décisions. Chaque ligne exige votre autorisation avant exécution, et tout déploiement aussi.

## P0 — avant toute communication publique
| # | Action | Réf. | Effort |
|---|---|---|---|
| 1 | Protéger `/api/generate` (session + quota) | A1 | petit |

## P1 — avant ouverture commerciale
| # | Action | Réf. | Effort |
|---|---|---|---|
| 2 | Confirmation d'e-mail avant l'essai | A2 | moyen |
| 3 | Limite de débit IA par utilisateur | A3 | petit |
| 4 | `CRON_SECRET` obligatoire en production | A5 | petit |
| 5 | Compléter les pages légales (vous) puis revue juridique | A7 | vous |
| 6 | Procédure RGPD d'export et de suppression (manuelle d'abord) | A6 | petit puis moyen |
| 7 | Décision sur un plafond global Agence | A4 | décision |
| 8 | Qualifier la conformité LinkedIn de l'engagement automatisé et des données de prospects envoyées à l'IA | doc 04 | analyse |
| 9 | Déployer #489 et #490, configurer Meta et déposer la revue d'application | doc 04 | vous |

## P2 — dans les semaines suivantes
| # | Action | Réf. |
|---|---|---|
| 10 | CI minimale (tests + build) | A12 |
| 11 | Invalidation des sessions au changement de mot de passe | A10 |
| 12 | CSP en mode rapport | A9 |
| 13 | Qualifier les 7 alertes `npm audit` | A11 |
| 14 | Test de restauration de sauvegarde | A14 |
| 15 | Documenter l'état des drapeaux de production | A13 |
| 16 | Limitation de débit partagée si passage à plusieurs instances | A8 |
| 17 | Suivi des jetons Meta et reconnexion guidée | A16 |

## P3
| # | Action | Réf. |
|---|---|---|
| 18 | Nettoyer le dossier `undefined/`, mettre à jour le README, renommer le paquet | A15 |

## Recommandation globale
Ne pas ouvrir l'inscription publique avant les points 1 à 4 et 5. Le produit peut être présenté à des bêta-testeurs invités dès la correction du point 1.


---

