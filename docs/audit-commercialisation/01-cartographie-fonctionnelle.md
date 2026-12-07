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
