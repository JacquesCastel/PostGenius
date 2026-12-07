# H — Contraintes et dépendances

## H1. Capital éditorial : où l'information vit aujourd'hui

Aucune entité « capital éditorial » n'existe, et le brief demande de n'en créer aucune. L'information est répartie :

| Composante du capital | Où elle vit | Entité / fichier |
|---|---|---|
| Sources | liens, notes, PDF/Word | `KnowledgeSource` (+ liens `KnowledgeSourceLink`), `lib/knowledge*.js` |
| Expertise | profil | `User.expertise`, `headline` |
| Identité / signature | profil | `User.name`, `headline`, `tone` |
| Éléments de langage | propositions et validés | `LanguageElement`, `LanguageProposal` |
| Style | posts importés, notes de style | `StylePost`, `User.styleNotes`, `postLanguage` |
| Audiences | profil | `User.targetAudience`, `leadIcp` (voir F : « lead » à reformuler) |
| Objectifs | profil | `User.commGoals`, `market` |
| Piliers | table dédiée | `EditorialPillar` |
| Consignes | table / routes dédiées | `/api/consignes`, `lib/consigneRules.js` |
| Mémoire de publication | posts passés, résultats | `Draft`, `lib/postMemory.js`, datalake posts |
| Corrections et apprentissages | habitudes détectées | `PostRemark`, `RemarkSuggestion`, `lib/editLearning.js`, `lib/editorial/learning.js` |
| Moments, événements | agenda éditorial | `Moment`, `Event` (module Événements : Agence) |
| Contexte d'activité | multi-activité | `Context` (`kind: activity`) |

Articulation actuelle : le profil et les sources alimentent la génération (`lib/generationContext.js`, `generationSource.js`) et les recommandations (`lib/editorial/recommendations.js`, `chat.js`) ; la mémoire de publication et les corrections reviennent dans les recommandations et le coach. Le pilotage passe par le tableau de bord (`lib/editorial/stats.js`, `performance.js`). La **trace** « pourquoi ce sujet, avec quelle source » n'existe que partiellement (`recoTrace.js`) : à confronter à la promesse « Vercéa mobilise ce que je sais ».

## H2. Dépendances avec les autres chantiers

| Dépendance | Nature | Effet sur le chantier UX |
|---|---|---|
| **P0 (PR #496)** | promesses du site, de l'application et du chat alignées sur l'existant | l'onboarding hérite de la règle : ne rien promettre de désactivé. Les reliquats « lead » (F5 à F8) restent à traiter |
| **D3 (PR #497 à #500)** | garde-fou central `features` via `GET /api/profile` | l'assistant ne contient aucun module désactivé ; #498 à #500 à déployer |
| **Site commercial (S0/S1)** | pages fermées par drapeaux (`SITE_*`) ; wireframes `K-wireframes-commerciaux-v3` | la continuité site → inscription passe par `signupSource` / `signupCampaign` (utm) ; l'inscription ne transporte pas le « parcours » choisi sur le site (pas de variable d'entrée par univers) |
| **Chantier d'intelligence stratégique (futur)** | n'existe pas | toute chaîne « angle justifié par la stratégie » est **DÉP** ; ne rien présenter comme disponible |
| **Dossier juridique (Lot J)** | en attente de relecture d'avocat | consentement de l'import de posts, mention des durées, CGU : à rouvrir si le parcours collecte plus de données (documents, voix) |
| **Moteurs éditoriaux A/B/B2/B2b** | gelés | le parcours ne peut pas en modifier le comportement ; il peut seulement en alimenter l'entrée (profil, sources) |
| **Tarifs et quotas** | `lib/plans.js` | Essentiel : 5 sources, 10 min de dictée/mois ; un onboarding fondé sur le dépôt de documents ou la voix se heurte à ces plafonds |

## H3. Contraintes techniques et d'organisation

- `app/app/page.js` : fichier monolithique ; toute modification de l'assistant est difficile à relire et à tester.
- Les tests de contenu sont des assertions sur le texte du code source (`scripts/*.test.mjs`) : ils verrouillent les libellés mais pas le comportement.
- Garde de conformité : tout module de la liste `RISK_FEATURES` reste invisible sans l'entrée de registre **et** la variable d'environnement.
- Quotas IA : budgets (`lib/aiBudget.js`, `AGENCY_AI_MONTHLY_BUDGET_EUR` en attente de décision) ; l'analyse de site et le premier post consomment du quota dès l'essai.
- Reprise d'étape côté navigateur uniquement ; une reprise inter-appareils demanderait un état serveur (nouvelle donnée, donc décision de conception).
- Ne pas modifier : moteurs A/B/B2/B2b, fichiers gelés, tarifs, quotas, autres projets Wharf.

## H4. Points à arbitrer avant toute conception (pour ChatGPT / Jacques)

1. Définition de l'**activation** (premier contenu créé vs chaîne source → validation) : cf. G3.
2. Place des **documents** et de la **voix** dans le parcours initial, au regard des quotas Essentiel (5 sources, 10 min) : cf. F1, F13, H2.
3. Statut de la **personne** dans l'univers Agence (aujourd'hui en dernière étape) : cf. F19.
4. Traitement des reliquats « lead » : PR distincte à demander (F5 à F8).
5. Univers Entreprise : aucune capacité démontrée ; à traiter exclusivement comme programme pilote.
