# Plan D3 — parcours vers les fonctions désactivées (PR distincte, non développée)

Statut : plan. Aucun code écrit. À réaliser dans une PR séparée de la PR P0, après autorisation.

## 1. Principe : un seul mécanisme, celui qui existe
La disponibilité réelle est déjà décidée côté serveur par `featureEnabled(id)` (`lib/compliance.js` : validation documentée dans `lib/complianceRegistry.js` **et** réglage `COMPLIANCE_FEATURES`). On n'ajoute **aucun** registre, drapeau ni réglage.
- **Exposition** : `GET /api/profile` (déjà appelé par l'application au chargement) renvoie en plus `features: { lead_scoring: bool, comment_reply_ai: bool, auto_engagement: bool }`, calculé uniquement par `featureEnabled`. Champ additif, sans migration. `GET /api/leads` expose déjà `scoringAvailable` (P0) ; il pourra lire la même source.
- **Côté écran** : un petit utilitaire `useFeature(id)` lit ce champ ; absent ou `false` ⇒ fonction masquée (défaut sûr : indisponible).
- **Contrôles serveur inchangés** : le middleware (`complianceGate`) continue de répondre 403 `feature_disabled`, que l'écran soit masqué ou non. La PR ne modifie ni `lib/compliance.js` ni `middleware.js`.
- **Réactivation** : quand une fonction est validée (registre + variable), les écrans réapparaissent sans nouveau déploiement de code.

## 2. Traitement par élément (état actuel → cible)
| Élément | Localisation | Aujourd'hui | Cible |
|---|---|---|---|
| Menu « Interagir » | `app/app/page.js` ~22135, 22151, 22195 | Visible. L'écran mélange engagement sur posts tiers (`auto_engagement`, coupé) et réponse manuelle aux commentaires reçus sous vos posts (disponible) | **Conserver** l'entrée tant que la réponse manuelle existe, renommer en « Commentaires » si décision ; masquer dans l'écran la partie « commenter/réagir sur un post de tiers » quand `auto_engagement` est faux |
| EngageView | `app/app/page.js:863`, rendu 13796 et 24702 | `POST /api/linkedin/engage` → 403 si on l'utilise ; suggestion IA `comments/suggest` (coupée) appelée ligne ~1145 | Masquer le bloc d'engagement tiers et le bouton « Suggérer une réponse » si faux ; **garder** la réponse manuelle (`POST /api/linkedin/comments`) |
| Menu « Leads » | ~22136, 22152, 22201 | Visible, écran Contacts déjà corrigé (P0) | Renommer « Contacts » (libellé), conserver l'écran |
| Qualification et approche IA | `components/LeadsView.js` | Corrigé en P0 via `scoringAvailable` | Brancher sur la source commune (`features.lead_scoring`) |
| Onboarding, étape « leads » | ~14173, 14182, 19594 | Présente l'alimentation automatique des leads | Reformuler en « suivre vos contacts à la main » ; si `lead_scoring` faux, ne pas mentionner qualification ni alertes |
| ShareView | `components/ShareView.js:205` | « Commenter ou réagir. Ouvre Interagir avec ce post » (engagement tiers) | Masquer l'action « Commenter » si `auto_engagement` faux |
| AgencyExtras (cloche) | `components/AgencyExtras.js:48-52` | Redirige les notifications `view: "engage"` / `"leads"` | Aucun changement de logique : les notifications `engage` restent valables (réponse manuelle) ; celles de type `leads` ne sont plus créées tant que la capture est coupée |

## 3. Notifications et e-mails
Constat (code) : la création de leads par commentaires de page est coupée (`captureLeads` renvoie 0), donc `notifyNewLeads` (`lib/pageComments.js`) ne s'exécute plus. En revanche, la notification « Nouveau sur votre page : N commentaire(s) » (kind `page_comment`, push + e-mail `equipe-commentaire-page`) est indépendante de la capture : elle reste active et renvoie vers « Interagir », où la réponse manuelle fonctionne.
| Message | État | Action |
|---|---|---|
| `new_leads` / e-mails `leads` (`lib/leadsMail.js`, `lib/teamEmails.js:75`, `lib/emailKinds.js` « equipe-leads ») | Dormants | Conserver le code ; en PR : si `lead_scoring` faux, ne pas envoyer (garde explicite) et marquer le type « désactivé » dans `lib/emailKinds.js` |
| `page_comment` / `equipe-commentaire-page` | Actifs | **Vérifier** que le texte ne promet pas de « proposition de réponse » IA (`commentText` « proposé en réponse », `lib/pageComments.js:~177`) ; sinon retirer la phrase. Décision : conserver ces alertes (elles reposent sur la lecture des commentaires, pas sur le scoring) |
| `lib/adminMail*`, `lib/aiPricing.js`, `lib/profileCompanion.js`, `lib/qualification.js` | Mentions de leads/qualification | Relevé en PR : corriger les libellés visibles ; aucun changement de comportement |

## 4. Tests prévus
1. Source unique : test que l'écran lit `features` et que `features` n'est calculé que par `featureEnabled`.
2. Garde serveur : les trois routes protégées renvoient 403 `feature_disabled` sans `COMPLIANCE_FEATURES` ou sans entrée de registre, écran visible ou non.
3. Non-régression des fonctions manuelles : POST/PATCH/DELETE `/api/leads`, export CSV, `POST /api/linkedin/comments` inchangés (tests de source existants).
4. Rendu : avec `features` vides, aucun bouton ni menu ne conduit à une fonction coupée.
5. Recette authentifiée : parcours complet d'un compte Essentiel, Pro et Agence.

## 5. Risques et décisions
- Risque de masquer trop (la réponse manuelle doit rester accessible) : couvert par le test 3 et par la recette.
- **Décision** : renommer « Interagir » en « Commentaires » et « Leads » en « Contacts » (impact : navigation, aide, articles).
- Aucune modification des tarifs, quotas ou moteurs ; aucune nouvelle entité, route ou interface.
