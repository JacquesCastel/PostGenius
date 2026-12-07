# M — Cartographie technique : composants existants réutilisables pour un futur référentiel stratégique

**Statut : cartographie en lecture seule. Aucun moteur, aucun fichier gelé, aucun schéma modifié ; aucun moteur supplémentaire n'est proposé.** La conception métier du référentiel (contenu, vocabulaire, validation par le communicant) est conduite séparément. Ce document répond à une seule question : *quelles entités et quels composants existent déjà et pourraient, à terme, être reliés à un référentiel persistant, validé par le communicant ?* Source : `prisma/schema.prisma`, `lib/`. Les noms de champs sont ceux du dépôt ; je n'ai rien exécuté.

## 1. Ce que la F2 a constaté
Les étapes 1 à 6 (diagnostic, stratégie, positionnement, cibles, messages, piliers) sont faibles ou absentes ; les étapes 7 à 9 (rédaction, contrôle, programmation) sont fortes. Les données stratégiques existent aujourd'hui **dispersées, en texte libre et sans validation formelle**.

## 2. Entités persistantes qui portent déjà de la stratégie
| Notion stratégique | Où elle vit | Forme | Validation par l'humain | Remarques |
|---|---|---|---|---|
| Positionnement, marché | `User.market`, `Context.market`, `Context.businessDescription` | texte libre | saisie directe | pas de version, pas d'historique |
| Cibles | `User.targetAudience`, `Context.targetAudience`, `Context.leadIcp`, `User.leadIcp`, `EditorialRecommendation.audience` | texte libre | saisie directe | une seule cible par champ ; pas de segments structurés |
| Objectifs de communication | `Context.commGoals` (CSV), `EditorialRecommendation.objective` | CSV / texte | saisie | pas de lien objectif → métrique |
| Voix de marque | `Context.brandVoice`, `Context.editorialLine`, `User.tone`, `User.styleNotes`, `LanguageElement` (use/avoid/phrase), `StylePost` (anciens posts) | texte + lignes structurées | **oui** : propositions de l'IA (`LanguageProposal`) acceptées ou ignorées, jamais appliquées seules | modèle de validation le plus abouti du dépôt |
| Piliers éditoriaux | `EditorialPillar` (nom, description, ordre, `isDefault`), `Draft.pillarId`, `EditorialRecommendation.pillarId` | entité structurée | création/ordre par l'utilisateur ; l'IA peut proposer (`LanguageProposal.kind = "pillar"`) | seule entité stratégique déjà **relationnelle** |
| Thèmes et ligne | `Context.themes` (CSV), `Context.editorialLine`, `Context.postGenres` | CSV / texte | saisie | |
| Entités de contexte | `Context` (une entreprise ou un sujet personnel, `kind`), `Moment` (temps forts) | entité structurée | saisie | héritage voix/cible/datalake par `Moment` |
| Matière et preuves | `KnowledgeSource` (`facts`, `insights.themes/vocabulary/positions`, `embedding`), `KnowledgeSourceLink`, `DatalakeBrief` | entité + JSON | relecture/correction par l'utilisateur ; faits vérifiés dans la source | porte déjà « positions » et « vocabulaire » extraits |
| Décisions et mémoire | `EditorialRecommendation.status` (proposée→générée/planifiée/ignorée/rejetée), `PostRemark`, `RemarkSuggestion`, `CopilotMessage`, postMemory (`lib/postMemory.js`) | entités + journaux | feedback explicite | trace de ce que l'utilisateur accepte ou rejette |
| Résultats | `PostPerformance`, `StatSnapshot`, `Event`, coach (`lib/coach.js`) | mesures | — | permettraient de relier stratégie → effets |
| Concurrence | `Competitor`, `CompetitorEntry` | entités | saisie | existant, hors périmètre ici |

## 3. Composants de code qui lisent ces entités (points de raccord possibles)
| Composant | Rôle actuel | Raccord envisageable (lecture seule d'abord) |
|---|---|---|
| `lib/contextOverlay.js` | pose les champs de l'entreprise **par-dessus** le profil de la personne ; remplace entièrement, sans fuite entre entreprises | modèle de référence pour isoler un référentiel **par client/entreprise** |
| `lib/generationContext.js`, `lib/datalakeBlock.js` | assemblent profil + sources + éléments de langage + exemples de style + mémoire pour chaque génération | point unique où un bloc « référentiel » pourrait être **ajouté en lecture** |
| `lib/knowledge.js`, `lib/knowledgeSemantic.js`, `lib/knowledgeText.js` | extraction de faits/insights, recherche sémantique | source de propositions (thèmes, positions) à faire valider |
| `lib/editorial/pillars.js`, `lib/editorial/recommendations.js` | piliers et « Que publier ? » avec justification | consommateurs naturels d'un référentiel (équilibre par pilier, objectif, cible) |
| `lib/languageStore.js` / `LanguageProposal` | proposition IA → validation → jamais appliquée seule | **patron de validation** à reprendre : proposer, faire valider, historiser |
| `lib/advisor*.js` | conseiller éditorial sur le brief (moteur B2/B2b, fichiers à ne pas toucher) | tel quel ; ne pas modifier |
| `lib/coach.js`, `lib/editorial/performance.js` | lecture des résultats mesurés | relier un objectif à des mesures, plus tard |
| `app/api/mcp`, `lib/accountData.js` | accès par assistant et export des données | périmètre à inclure dans les exports et la suppression de compte si le référentiel existe |
| `lib/aiLedger.js` | plafonds de dépense IA | tout appel IA nouveau devra y passer |

## 4. Écarts constatés (ce qu'aucune entité ne porte aujourd'hui)
1. Un **objet « stratégie »** versionné et daté (qui l'a validée, quand, avec quel périmètre). Aujourd'hui : champs épars, sans statut ni historique.
2. Des **segments de cibles** structurés (plusieurs cibles, priorités) ; il n'existe qu'un champ texte par contexte.
3. Un lien explicite **objectif → pilier → recommandation → mesure** (les colonnes existent mais ne sont pas reliées par une clé).
4. Un **statut de validation** commun (aujourd'hui seul le circuit `LanguageProposal` le fait).
5. Un **historique** des changements de positionnement.

## 5. Contraintes à respecter par tout futur développement
- Ne pas modifier A, B, B2, B2b ni les fichiers gelés (`learning-frozen.test.mjs`, vérification de hash) : un référentiel ne s'insère que **en amont**, comme donnée lue par `generationContext`.
- Validation par le communicant avant tout usage ; rien d'appliqué seul (patron `LanguageProposal`).
- Cloisonnement agence : un référentiel par client, jamais partagé ; reprendre le comportement de `contextOverlay` (remplacement complet, aucune fuite).
- RGPD : intégrer au registre, à l'export et à la suppression de compte (`lib/accountData.js`) ; mention dans la confidentialité (juriste).
- Aucune promesse commerciale d'« assistance à la construction de la stratégie » : horizon futur, non vendu.

## 6. Questions pour la conception métier (hors de ce chantier)
Quelle granularité de stratégie (marque, campagne, trimestre) ? Qui valide (communicant seul, client d'agence) ? Quelle durée de vie et quel historique ? Quels champs sont obligatoires pour débloquer les propositions éditoriales ? Comment éviter que le référentiel devienne un formulaire à remplir avant de pouvoir écrire ?
