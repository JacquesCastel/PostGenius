# Chantier C — Rapport de conformité des intégrations

Date : 2026-12-05. Analyse **du code** (appels réels, périmètres demandés, flux de données). Ce n'est **pas un avis juridique** et je n'ai pas pu confirmer l'état des produits API approuvés sur votre application LinkedIn ni relire le texte en vigueur des conditions (Developer AI Policy, Restricted Uses of LinkedIn Marketing APIs and Data, API Terms). **Chaque ligne « à confirmer » demande une confirmation écrite de LinkedIn ou un avis juridique** avant réactivation.

## 1. Décision appliquée
Trois fonctions dont la conformité n'est pas démontrée sont **désactivées par défaut** (`lib/compliance.js`, appliqué au middleware) :

| Identifiant | Fonction | Routes fermées (403 `feature_disabled`) |
|---|---|---|
| `lead_scoring` | Qualification de prospects (notation par IA, message d'approche) et enregistrement automatique des commentateurs d'une page en « leads » | `POST /api/leads/score`, `POST /api/leads/[id]/approach` ; capture coupée dans `lib/pageComments.js` |
| `comment_reply_ai` | Génération de réponses à des commentaires de tiers | `POST /api/linkedin/comments/suggest` |
| `auto_engagement` | Commentaires et réactions sur des posts de tiers | `POST /api/linkedin/engage` |

**Réactivation** : impossible par un simple réglage. Il faut (1) une validation complète dans `lib/complianceRegistry.js` (qui, quand, document de référence, preuve), relue dans l'historique du dépôt, **et** (2) le réglage serveur `COMPLIANCE_FEATURES`. Le registre livré est vide. Testé : `scripts/compliance-gate.test.mjs` (9 tests). État consultable par un administrateur : `GET /api/admin/compliance`.

Effets visibles : l'écran Leads ne se remplit plus automatiquement ; les boutons de notation, d'approche, de suggestion de réponse et d'engagement répondent par un message d'erreur explicite. Les leads saisis à la main, la lecture et l'envoi manuel de réponses sur vos propres posts, la publication et les statistiques ne changent pas.

## 2. Appels LinkedIn réels et périmètres demandés
| Usage | Endpoint (code) | Périmètre demandé | Remarque |
|---|---|---|---|
| Connexion profil | `/v2/userinfo` | `openid profile w_member_social` | Standard (Sign in / Share on LinkedIn). |
| Publication profil | `/rest/posts`, `/rest/images`, `/rest/documents`, `/rest/videos` | `w_member_social` | Standard. |
| Pages entreprise | `/rest/organizationAcls`, `/rest/organizations/{id}` | `rw_organization_admin` | Community Management API : **à confirmer que le produit est approuvé**. |
| Publication page | `/rest/posts` | `w_organization_social` | Idem. |
| Statistiques page | `organizationPageStatistics`, `organizationalEntityShareStatistics` | `rw_organization_admin` | Idem. |
| Statistiques profil | `r_member_postAnalytics` (parcours séparé) | `r_member_postAnalytics` | Produit réservé : **à confirmer**. |
| Commentaires reçus (page) | `organizationalEntityNotifications`, `socialActions/.../comments` | `r_organization_social_feed`, `w_organization_social_feed` | Lecture de contenu de tiers : conservée mais voir §3. |
| Recherche de personnes à mentionner | endpoint de mentions | `r_organization_followers` | **À confirmer** ; désactivable par `LINKEDIN_PEOPLE_SEARCH=0`. |
| Profil d'un commentateur | `/v2/people/(id:…)` | — (appelé avec le jeton de la page) | Refus fréquents ; usage lié à `lead_scoring`, donc coupé. |
| Commentaires / réactions de tiers | `/rest/socialActions/…`, `/rest/reactions` | `w_member_social` | `auto_engagement`, coupé. |

Écarts à lever : produits API réellement approuvés pour votre application (liste sur le portail développeur) et correspondance avec les périmètres du tableau ; le code prévoit des replis (`/v2/socialActions`) qui ne doivent pas servir à contourner un refus de produit.

## 3. Analyse fonction par fonction
| Fonction | Données de tiers | IA | Risque | Décision |
|---|---|---|---|---|
| Notation de prospects | poste, entreprise, texte du commentaire (le nom n'est pas transmis pour la note ; le prénom l'est pour l'approche) | Anthropic | **Élevé** : données LinkedIn de personnes tierces utilisées pour du démarchage et traitées par une IA ; restrictions de l'usage des données des API marketing. | Désactivée. |
| Réponses aux commentaires | texte du commentaire (sans l'identité) | Anthropic | **Moyen** : contenu de tiers envoyé à un modèle d'IA ; l'envoi reste manuel. | Désactivée. |
| Engagement sur posts de tiers | texte saisi par l'utilisateur | — | **Moyen à élevé** : actions à l'initiative de l'utilisateur mais exposant à la qualification d'automatisation ; plafonds horaires (15 commentaires, 40 réactions) déjà présents. | Désactivée. |
| Premier commentaire automatique sous son propre post (`lib/publish.js`) | aucune | — | Faible : sur son propre contenu. | Inchangée, à lister dans la demande de confirmation. |
| Génération de posts, retouche, planification, statistiques propres | aucune donnée de tiers | Anthropic / OpenAI | Faible. | Inchangée. |

Mesures déjà en place et conservées : effacement du profil d'un commentateur après 24 h et du lead après 48 h (`purgeExpiredLeads`), aucune revente ni export de ces données.

## 4. Meta
La connexion Instagram / Facebook dépend de la revue d'application Meta (`pages_manage_posts`, `pages_show_list`, `pages_read_engagement`). **Le lancement LinkedIn n'est conditionné ni à cette revue ni aux fonctions Meta** : elles restent hors périmètre de promesse commerciale tant que la revue n'est pas obtenue.

## 5. Pour réactiver une fonction (procédure)
1. Demander par écrit à LinkedIn (support du programme développeur) si la fonction visée est autorisée avec les produits approuvés de l'application, en décrivant exactement le flux de données (voir §3).
2. Archiver la réponse dans `docs/phase2/validations/`.
3. Ajouter l'entrée dans `lib/complianceRegistry.js` (relue en revue de code).
4. Renseigner `COMPLIANCE_FEATURES` côté serveur et déployer (décision de mise en production à part).

## 6. Textes publics à mettre à jour (sans effet tant que vous ne validez pas)
La politique de confidentialité décrit encore l'écran Leads et la notation comme actifs, et la liste des sous-traitants omet Stripe (paiement), Meta (si activé), remove.bg (détourage d'images), Umami (mesure d'audience). Voir le registre des traitements : `C-registre-traitements.md`.
