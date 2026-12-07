# D — Cartographie technique par étape

Tous les composants sont dans `app/app/page.js` (fichier unique très volumineux). Statuts : voir README.

## D1. Étape par étape (Expert)

| Étape | Fonction / objectif utilisateur | Composants | API | Données enregistrées | Entités | Dépendances techniques | Accès | Réutilisable Agence / Entreprise |
|---|---|---|---|---|---|---|---|---|
| 1 Identité | Dire qui signe : nom, expertise, titre | `OnboardingWizard` (kind `identity`) | `PUT /api/profile` | `name`, `expertise`, `headline`, `themes` (thème du premier post) | `User` (champs profil) | — | compte connecté | Oui : mêmes champs ; pour un client, l'expertise est reportée à l'étape « personne » |
| 2 Sites et entreprise | Faire lire le site, confirmer, compléter | kind `company`, `OnboardingSitesAside`, `OnboardingSitesStep` | `POST /api/profile/analyze`, `PUT /api/profile`, `POST /api/contexts` (sites supplémentaires) | `website`, `companyName`, `businessDescription`, `targetAudience`, `market`, `themes`, `commGoals`, `expertise` | `User`, `Context` (`kind: activity`) | lecture de page (fetch serveur), appel IA ; quotas IA (`aiGuard`, `aiLedger`) | idem | Oui (Agence : lancé automatiquement) ; `Context` est déjà le support du multi-activité |
| 3 Cible | Décrire la cible et le « bon lead » | kind `lead` | `PUT /api/profile` | `targetAudience`, `leadIcp` | `User` | — | idem | Oui |
| 4 Voix | Ton, langue, style, anciens posts | kind `voice`, `ImportPostsPanel` | `PUT /api/profile`, `POST /api/profile/import-posts/analyze` puis `/api/profile/import-posts` (`lib/postImport.js`) | `styleNotes`, `themes`, `tone`, `postLanguage`, `styleImportedAt` ; posts importés | `User`, `StylePost`, `LanguageElement` (via analyse) | analyse IA des posts, consentement explicite | idem | Oui (Agence : par client) |
| 5 Où publier | Connecter LinkedIn | `PublishWhereStep` | `GET /api/linkedin/me`, `GET /api/linkedin/organizations`, `/api/linkedin/auth` (OAuth) | jetons (chiffrés) | `LinkedInAccount` | OAuth LinkedIn, `lib/crypto.js` | page entreprise : plan ≠ Essentiel | Oui ; Agence : `ClientPageStep` (la page est connectée par l'agence) |
| 6 Premier post | Voir le copilote écrire | `OnboardingFirstPost` | `POST /api/generate`, `POST /api/remarks`, `POST /api/drafts` | brouillon, remarques | `Draft`, remarques (`PostRemark`), `RemarkSuggestion` | génération IA, `generationContext` (profil + éventuelles sources), quota posts du plan | `checkAccess` si Stripe actif | Oui |
| Fin | Récapitulatif | `OnboardingRecap` | `PUT /api/profile` (`onboarded: true`) | `onboardedAt`, `postsPerWeek` | `User` | — | — | Oui |

## D2. Ce qui n'est PAS dans l'assistant mais existe dans l'application

| Capacité | Routes principales | Entités | Statut |
|---|---|---|---|
| Base de connaissances (liens, notes) | `GET/POST /api/knowledge`, `/api/knowledge/[id]`, `/reanalyze`, `/suggest`, `/ideas` | `KnowledgeSource` (+ vecteurs) | OP |
| Documents PDF / Word (8 Mo) | `POST /api/knowledge/upload` (`lib/docExtract.js`) | `KnowledgeSource` | OP |
| Moteur de connaissances (chat, brief, mémoire) | `/api/knowledge/engine/{chat,brief,remember}` | `KnowledgeSource`, `Moment` | OP |
| Dictée et interview guidée | `/api/transcribe`, `/api/transcribe/interview`, `/api/transcribe/clean` | usage minutes | OP (quota plan) |
| Éléments de langage | `/api/datalake/language`, `/elements/[id]`, `/proposals/[id]` | `LanguageElement`, `LanguageProposal` | OP |
| Piliers éditoriaux | `/api/editorial/pillars` | `EditorialPillar` | OP |
| Recommandations « Que publier ? » | `GET /api/editorial/recommendations`, `/[id]`, `/api/editorial/chat`, `/api/editorial/watch` | `EditorialRecommendation` | OP (Pro : veille) |
| Consignes, remarques | `/api/consignes`, `/api/remarks` | `PostRemark` (`lib/remarks.js`), `RemarkSuggestion`, consignes | OP |
| Mémoire de publication | `lib/postMemory.js`, `/api/datalake/posts` | `Draft`, posts datalake | OP |
| Apprentissage par corrections | `lib/editorial/learning.js`, `lib/editLearning.js`, suggestions d'habitude (`pendingSuggestions`) | — | OP |
| Seconde vie d'un contenu | `/api/repurpose/*` | médias | OP (Pro/Agence) |
| Campagnes | `/api/campaign/*`, `/api/campaigns` | campagnes | OP (Pro/Agence) |
| Instagram | `/api/instagram/*` | `InstagramAccount` | EXP (configuré en production) |
| Facebook | `/api/facebook/*` | `FacebookAccount` | DÉS (non configuré, 0 compte) |
| Scoring de leads, réponse IA aux commentaires, engagement auto | `RISK_FEATURES` | — | DÉS (garde `lib/compliance.js`) |
| Veille stratégique / analyse d'entreprise | — | — | DÉP / ABS |

## D3. Écrans réutilisables sans changement de modèle de données

- Les champs de profil utilisés par l'assistant sont les mêmes que ceux de la fiche « Profil » (`PROFILE_STAGES`) : l'assistant est une vue séquentielle de ces champs, avec `PUT /api/profile` partagé.
- Le mécanisme d'agence réutilise le même `OnboardingWizard` (prop `forClient`) ; seuls les libellés (fonction `me(self, client)`) et la liste d'étapes changent.
- `ImportPostsPanel` est partagé entre l'assistant et le profil.

## D4. Contraintes techniques observées

- Un seul composant monolithique (`OnboardingWizard`) concentre états, appels et rendu des 6 étapes : toute évolution passe par ce composant.
- La liste d'étapes est une constante locale (`ONBOARDING_STEPS`), distincte de `PROFILE_STAGES` (liée par `stageId`).
- Le plan (`user.plan`) conditionne la page entreprise ; aucune autre étape n'est conditionnée par le plan.
- `lib/appV2.js` : en production `APP_V2=1`. L'assistant s'affiche avant le shell et n'est pas conditionné par `APP_V2` (à vérifier sur un compte neuf).
