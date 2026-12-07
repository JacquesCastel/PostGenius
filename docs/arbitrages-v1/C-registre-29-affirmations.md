# C — Registre détaillé des 29 affirmations commerciales (+ 7 découvertes au contrôle P0)

Catégories : **1** vérifiée et publiable · **2** publiable sous réserve de reformulation · **3** non démontrée · **4** inexacte ou obsolète. « Flag » = dépendance à un interrupteur. « Test » = fichier de `scripts/` qui couvre le point (« — » = aucun test repéré). Les lignes renvoient à `main` à `50b613d`. Les IDs d'origine du Lot 05 sont entre parenthèses.
Limite générale : l'état **en production** (drapeaux, textes en base) n'est pas lu ici.

## Catégorie 4 — inexactes ou obsolètes (7 + 7 découvertes)
| N° | Page et formulation | Fonctionnalité / mécanisme | Source technique | État réel | Flag | Test | Limites | Décision |
|---|---|---|---|---|---|---|---|---|
| N01 (A1) | `/tarifs`, application : « Base de leads et matching avec votre cible, noté par l'IA (… automatique depuis les commentaires de page) » ; « Page entreprise : … leads » (`lib/planFeatures.js:17,28`) | Notation de prospects, capture des commentateurs | `lib/compliance.js` `lead_scoring` ; `lib/complianceRegistry.js` (vide) ; `lib/leads.js` | **Bloqué** (403 `feature_disabled`) ; capture coupée | `COMPLIANCE_FEATURES` + registre | `compliance-gate.test.mjs`, `leads-mail.test.mjs` | Réponse écrite de LinkedIn attendue | Reformuler (D, P0-01/02) |
| N02 (A2) | `/fonctionnalites` : section « Vos commentateurs deviennent des leads, comparés à votre client idéal » (`:506-537`) ; méta « base de leads » (`:15`) | idem | idem | idem | idem | — | Page historique | Supprimer la section (P0-03/04/05) |
| N03 (A3) | `/fonctionnalites` « Commentez et réagissez à n'importe quel post LinkedIn » (`:484-504`) ; `/tarifs` « Interactions LinkedIn (commenter, réagir) » (`planFeatures.js:15`) ; « Partager vers Vercéa : commenter… » (`:154`) | Engagement sur posts de tiers | `compliance.js` `auto_engagement` (`/api/linkedin/engage`) | **Bloqué** | idem | `compliance-gate.test.mjs` | Risque de qualification en activité automatisée | Supprimer (P0-10/11/12) |
| N04 (A4) | `/comment-ca-marche` : « Commentez et répondez à votre réseau depuis l'écran Interagir, avec des suggestions écrites dans votre voix » (`:91`) | Suggestions de réponses | `comment_reply_ai` (`/api/linkedin/comments/suggest`) | **Bloqué** | idem | idem | Texte de tiers envoyé à une IA | Supprimer la phrase (P0-09) |
| N05 (A5) | `/securite` : « Rien n'est publié sans une action de votre part » (`footer-pages.js:105`) | Programmation ; publication autonome du copilote | `lib/editorial/autopilot.js` (opt-in `autoPublishThreshold`, retiré aux clients d'agence) | Inexact : post programmé = pas de clic au départ ; autonome = sans relecture | réglage utilisateur | `autopilot-duplicates.test.mjs` (autres aspects) | Texte éditable en base | Reformuler (P0-15) |
| N06 (A6) | CGU §6 : « tarifs affichés sur la page d'accueil… abonnement mensuel » (`footer-pages.js:43`) | Facturation | `lib/plans.js` (`ANNUAL_MONTHS=9`), checkout `interval=year` | Offre annuelle existe ; tarifs sur `/tarifs` | texte en base | — | **Juridique** | Reformuler, validation juriste (P0-21) |
| N07 (A7) | CGU, confidentialité, mentions : « [À COMPLÉTER : …] » (`:47,57,163`) | Mentions obligatoires | `lib/footer-pages.js` ; `lib/institutionnel` garde-fou `SITE_LEGAL` | Visible si non remplacé en base | `SITE_LEGAL` | `institutionnel.test.mjs` | État réel inconnu | Relire en ligne ; informations Wharf à saisir (P0-22) |
| N30 | **Assistant public** (sur toutes les pages via `SiteFooter`) : « Leads et matching… notées par l'IA » ; « leads automatiques » ; « pour le commenter » (`app/api/chat/route.js:29-30,43-44`) | Prompt système du chat | idem N01/N03 | Promesse orale du site, **non listée au Lot 05** | idem | — | Réponse du modèle variable | Reformuler le prompt (P0-08/14) |
| N31 | Ancienne accueil `LegacyHome` : carte « Leads et matching » (`:38`) | idem | idem | Visible si `SITE_ACCUEIL` fermé | `SITE_ACCUEIL` | `accueil.test.mjs` (autres aspects) | Contenu en partie éditable en base | Supprimer ou reformuler (P0-07) |
| N32 | `lib/landing.js:45` : « Interactions LinkedIn (commenter, réagir) » (offre Pro par défaut) | idem N03 | idem | Valeur par défaut ; base prioritaire | texte en base | — | Base inconnue | Supprimer (P0-13) |
| N33 | `lib/landing.js:93` : « laissez le pilote automatique gérer de bout en bout » | Publication autonome | idem N05 | Promesse sans réserve | texte en base | — | idem | Reformuler (P0-18) |
| N34 | Animation `BrandMotion` : funnel « Commentaires → Leads notés par l'IA » (`:7,269-270,306-308,494,525`) | idem N01 | idem | Affichée sur `LegacyHome`, `/motion` (noindex) | `SITE_ACCUEIL` | — | Composant complexe | Retirer l'animation de la page ou le segment (P0-08b) |
| N35 | Confidentialité : traitement de notation d'un lead détaillé (`footer-pages.js:77,121`) | Information RGPD | idem N01 | Décrit un traitement **désactivé** | texte en base | — | **Juridique** | Reformuler en « désactivé à ce jour » (P0-08c) |
| N36 | `lib/planFeatures.js:12` « Programmation & pilote automatique » (3 plans) ; `/fonctionnalites:540` titre « pilote automatique » | Programmation / publication autonome | idem N05 | Deux notions confondues | — | — | — | Séparer (P0-16/17) |

## Catégorie 2 — publiables sous réserve de reformulation (9)
| N° | Page et formulation | Mécanisme | Source | État réel | Flag | Test | Limites | Décision |
|---|---|---|---|---|---|---|---|---|
| N08 (B1) | `/tarifs` : « 14 jours d'essai gratuit, sans carte bancaire » | Essai géré par l'app | `lib/plans.js:62` ; `app/api/stripe/checkout` sans `trial_period` | Cohérent | `ACCESS_MODE` (`lib/access.js`, bêta vs ouvert) | `essai-testeurs.test.mjs` | Texte change selon le mode | Publier ; vérifier le mode en prod |
| N09 (B2) | `/tarifs` : « Posts illimités » (Pro, Agence) | Quota | `plans.js` ; astérisque ; CGU §4 | Vrai avec réserve ; limites techniques non citées | — | `ai-budget.test.mjs` (budgets) | 10/min, 100/jour non annoncés | Ajouter une phrase (P0-23) |
| N10 (B3) | « Support prioritaire » (Agence) | — | `planFeatures.js:29` | Aucun délai défini | — | — | Aucun SLA | Définir ou retirer |
| N11 (B4) | `/produit`, accueil : « Un chiffre absent de vos informations est signalé » | Contrôle des chiffres | `lib/figureCheck.js` | Vrai ; limites écrites ; 6 chiffres max | — | `figure-check.test.mjs`, `campaign-figures.test.mjs`, `series-figures.test.mjs` | Indicatif ; efficacité non publiée | Publier avec limites |
| N12 (B5) | Accueil/produit : assistants IA « préparent des brouillons, ne publient rien » | MCP | `app/api/mcp`, instruction serveur | Exact | `ACCESS` Pro/Agence | — | Clé API = accès au compte | Publier, lier `/securite` |
| N13 (B6) | `/securite` : « serveur en Allemagne, base de données à Francfort » | Hébergement | `footer-pages.js:105,109` | Non vérifiable ici | — | — | Région Neon à confirmer ; sous-traitants IA hors UE | Confirmer ; ajouter transferts (juriste) |
| N14 (B7) | `/agences` : « chaque client est un compte à part » | Isolation | `lib/agency.js`, banc phase 2 B | Vrai selon banc interne | — | `agences.test.mjs`, `security-ownership.test.mjs` | Banc local, IA simulée | Publier sans chiffre, ou « test au banc » |
| N15 (B8) | Articles (leads, commentaires, MCP, « en 5 minutes », « multiplie la portée ») | divers | Lot 04 | Non relus en base | — | — | Texte en base | Retouches ciblées après export |
| N16 (B9) | `/fonctionnalites` « Apprend de vos choix (Générer / Ignorer) » ; `LegacyHome` « s'affine avec le temps » | Apprentissage par feedback | `lib/editorial/learning.js` (gelé) | Existe ; effet non démontré | — | `learning-frozen.test.mjs` (gel) | Pas un modèle d'engagement (le code le dit) | « Tient compte de vos choix » |

## Catégorie 3 — non démontrées (3)
| N° | Formulation | Pourquoi | Décision |
|---|---|---|---|
| N17 (C1) | « À votre voix » / « rédaction à votre voix » | Fidélité de voix : mesure interne seulement (4,89/5, un juge IA) | Qualifier ; programme expérimental (F, volet 4) |
| N18 (C2) | Coach « ce qui marche chez vous » | Existe (≥ 8 posts, niveau de confiance) ; utilité non prouvée | Conserver avec limites déjà écrites |
| N19 (C3) | « Publication… sans mot de passe LinkedIn » / API officielle | Vrai techniquement ; autorisations de plateforme non confirmées par écrit | Conserver sans l'étendre |

## Catégorie 1 — vérifiées et publiables (10)
| N° | Formulation | Source | Test | Réserve |
|---|---|---|---|---|
| N20 (D1) | Prix 19/49/129 € HT ; 25 clients, 5 utilisateurs ; quotas | `lib/plans.js` (source unique) ; cohérent avec `landing.js` et l'assistant | `agences.test.mjs`, `appv2.test.mjs` | Prix Stripe à comparer à la main |
| N21 (D2) | Contrôle de forme : note sur 100, règles fixes, même texte même note | `lib/score.js`, `/scoring` | `scoring-page.test.mjs` | — |
| N22 (D3) | Coach : rien avant 8 posts mesurés | `lib/coach.js` `MIN_MEASURED=8` | `coach.test.mjs` | — |
| N23 (D4) | Dictée : enregistrement non conservé, texte gardé | route `transcribe` | — | Test à écrire |
| N24 (D5) | Pas de SOC 2 / ISO 27001 | texte de `footer-pages.js:149` | — | — |
| N25 (D6) | Export et suppression de compte ; effacement des données LinkedIn | `app/api/account/export`, `app/api/linkedin/delete-data` | `account-data.test.mjs` | — |
| N26 (D7) | Données de commentateurs effacées en 24 h / 48 h | `lib/leads.js` (`COMMENT_TTL_MS`) | `compliance-gate.test.mjs` (partiel) | Sans objet tant que la fonction est bloquée |
| N27 (D8) | Jetons chiffrés AES-256 ; session 30 j ; réinitialisation 1 h ; support lecture seule 2 h | `/securite` ; phase 2 A/D | `security-phase2.test.mjs` (partiel) | Contrôle texte↔code de chaque durée à faire |
| N28 (D9) | Test E4 : 70 textes, 7 conditions, limites | `/preuves/test-e4`, `docs/e4-chiffres` | `preuves-e4.test.mjs`, `e4-*.test.mjs` | Périmètre à rappeler (briefs incomplets) |
| N29 (D10) | Exemples « Exemple fictif » (accueil, scoring) | `HomeV2`, `/scoring` | `accueil.test.mjs`, `scoring-page.test.mjs` | — |

## Synthèse
29 affirmations d'origine : 7 en catégorie 4, 9 en catégorie 2, 3 en catégorie 3, 10 en catégorie 1. **7 émissions supplémentaires** (N30–N36) découvertes au contrôle P0 ; toutes en catégorie 4 ou liées. Aucune ne concerne un tarif ou un quota : **les prix et quotas sont cohérents entre `plans.js`, `landing.js` et l'assistant**.
