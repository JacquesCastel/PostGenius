# A — Intelligence éditoriale : F2 complet, annexes et analyse par étape métier

**Aucun développement du moteur n'est proposé ici.** Ce document décrit l'existant, avec ses niveaux de preuve, et ses écarts avec les besoins marketing.

## 0. Ce qui est transmis (dossier `A-annexes-f2/`)
| Pièce | Fichier | Rôle |
|---|---|---|
| F1 — Documentation des moteurs | `01-documentation-des-moteurs.md` | Fonctionnement des moteurs A/B/B2/B2b, conseiller, connaissances, campagnes, recommandations, apprentissage ; ce qui n'existe pas |
| F2 — Évaluation des capacités | `02-evaluation-des-capacites.md` | 10 capacités attendues, statut, preuve, limites ; écart avec une démarche complète ; 3 scénarios B2B fictifs ; comparaison B/B2/B2b |
| Annexes d'évaluation interne | `eval-editorial/` (README, `synthese-explo.md`, `comparatif-explo-B.md`, `resultats-B2.md`, `resultats-B2b-et-diagnostic.md`, `perimetre-B2.md`, `conseiller-v1.md`, `controle-chiffres.md`, `rapport-notation-explo-BE.md`, `briefs.json`, `dossier-releves.json`, `relecture-b2/`) | Données et protocoles des mesures internes |
| Recommandation sur la promesse | `demo-editoriale/recommandation-marketing.md` (+ README, protocole) | Avis sur « l'IA qui comprend votre point de vue » |
Précision : F2 ne comporte pas d'« annexes » nommées ; j'ai joint les documents qu'il cite et sur lesquels il s'appuie.

## 1. Les moteurs et leurs différences [F, source : F1 §1–2, `docs/eval-editorial/`]
| | A | B | B2 | B2b | Conseiller |
|---|---|---|---|---|---|
| Statut | Moteur par défaut (`EDITORIAL_ENGINE` absent) | Implémenté, **non retenu comme défaut** | Implémenté, **non retenu** | Implémenté, **non retenu** | Derrière `EDITORIAL_ADVISOR` (+ mode d'accès par administrateur) |
| Rôle donné au modèle | « Copywriting qui maximise l'engagement » | « Communication éditoriale » : posts justes, sans inventer | idem B | idem B | Flux autour du moteur, ne le modifie pas |
| Règle factuelle | Anti-invention générale | Frontière factuelle (faits / interprétations / manques) ; contradiction → n'affirmer aucune version | B + rôle de l'auteur, interdits étendus, volet réglementaire | B2 condensée, « inconnu » contraignant | Analyse du brief, vérification indépendante, reformulation proposée |
| Sortie en plus du texte | `why` | `why`, `advisory` | `analysis`, `advisory` | `analysis`, `audit`, `advisory` calculé | 3 états en code (prêt / manquant / bloqué) ; classement des passages |
| Mesure interne (18 cas) | 13/18 avec invention ; rigueur 2,11 ; 77,2/100 | 10/18 ; 2,89 ; 80,9/100 | 11/18 ; 2,72 ; ≈ 78,4/100 ; coût +85 %, durée +69 % | 10/18 ; 2,78 ; coût +79 %, durée +87 % | 12 cas : détecter 0,33, conseiller 0,00, décider 0,00 (A) |
| Niveau de preuve | Mesure interne | idem | idem | idem | idem + une conclusion : le statut « ready/verify/blocked » ne distingue pas un texte inventé d'un texte propre |
| Testé automatiquement | `engine-b*.test.mjs`, `eval-editorial.test.mjs` (comportement du code) ; E4 (moteur A) | `engine-b.test.mjs` | `engine-b2.test.mjs` | `engine-b2b.test.mjs` | `advisor.test.mjs`, `advisor-identity.test.mjs` |
**Ce qu'on ne sait pas** : la valeur de `EDITORIAL_ENGINE`, `EDITORIAL_ADVISOR`, `PERFORMANCE_INSIGHTS` **en production** (le relevé `scripts/prod-survey.sh` les affiche en lecture seule ; je ne les déduis pas).
Fichiers gelés (hash) : `app/api/generate/route.js` (+ imports directs), `lib/editorial/learning.js`, `stats.js`, `autopilot.js` : **non modifiables**.

## 2. Étape par étape
Légende des colonnes : **Existe** = présent dans le code · **Opérationnel** = actif par défaut, couvert par des tests unitaires de comportement · **Expérimental** = derrière un drapeau, non retenu, ou évalué seulement en interne · **Absent** · **Testé** = ce qui a réellement été testé et comment · **À démontrer** = ce qu'aucune preuve ne couvre.

### 1. Compréhension du contexte
| Existe | Opérationnel | Expérimental | Absent | Testé | À démontrer |
|---|---|---|---|---|---|
| Profil (activité 600 car., marché 300, ligne éditoriale 500, voix 400) ; 10 contextes ; sources ; brief de campagne importé (PDF/Word) ; interview guidée ; datalake (conversation guidée) | Profil, sources, import de brief | Interview vocale (composant présent, usage à confirmer) | Diagnostic structuré ; enjeux, marché, concurrents, cycle de vente ; critique d'un positionnement | Code et tests de structure ; fidélité à la marque **4,89/5** (mesure interne, un juge IA) | Que le produit « comprend » : F2 recommande « il **applique** votre positionnement » |
### 2. Identification des enjeux
| Existe | Opérationnel | Expérimental | Absent | Testé | À démontrer |
|---|---|---|---|---|---|
| Champs libres ; veille manuelle de concurrents (`competitors`) | Veille (Pro/Agence) | — | Enjeux structurés, hiérarchisation, détection de contradictions entre enjeux | Aucun test d'analyse | Toute capacité d'analyse d'enjeux (écart **fort**, F2 étape 1) |
### 3. Analyse des publics
| Existe | Opérationnel | Expérimental | Absent | Testé | À démontrer |
|---|---|---|---|---|---|
| Un champ « cible » (250 car.) ; `audience` par recommandation ; `leadIcp` par contexte | Champs | — | Segments, personas, attentes, objections, niveau de maturité ; **notation de personnes bloquée** (`lead_scoring`) | Code | Tout (écart **fort**) ; la voie « leads » est **désactivée** pour conformité |
### 4. Définition des objectifs
| Existe | Opérationnel | Expérimental | Absent | Testé | À démontrer |
|---|---|---|---|---|---|
| Objectifs de communication (liste libre 120 car.) ; un objectif par campagne/recommandation (notoriété, leads, expertise, recrutement) | Champs | — | Objectif commercial distinct ; lien objectif → indicateur → contenu | `qualification.test.mjs` (qualification d'un objectif de campagne) | F2 : **non couverte** ; « à définir avec le marketing avant tout développement » |
### 5. Orientation stratégique
| Existe | Opérationnel | Expérimental | Absent | Testé | À démontrer |
|---|---|---|---|---|---|
| Recommandations argumentées (3 à 6 pistes, justification, pilier, priorité, confiance) ; note stratégique via le copilote ; équilibrage des piliers ; anti-répétition sémantique | `recommendations.js`, `pillars.js`, `embeddings.js` | Copilote et conseils selon drapeaux | Document de stratégie persistant ; hypothèses ; alternatives comparées ; pertinence stratégique | `pillar-selector.test.mjs`, `reco-trace.test.mjs` (mécanique) | **Pertinence du raisonnement** : argumentation générée par le modèle, non contrôlée ; F2 : « pistes argumentées », pas une stratégie |
### 6. Construction des messages
| Existe | Opérationnel | Expérimental | Absent | Testé | À démontrer |
|---|---|---|---|---|---|
| Piliers classés à la main ; mots-clés classés ; remarques durables | Piliers | — | Hiérarchie message principal / secondaires / preuves ; bibliothèque de preuves typées | Code | Écart **fort** ; « opportunité réelle pour les agences » (F2) |
### 7. Conception éditoriale
| Existe | Opérationnel | Expérimental | Absent | Testé | À démontrer |
|---|---|---|---|---|---|
| Campagnes : brief structuré importé, plan (titre + angle) validé par le client, publication pilote par voix, lots, créneaux libres | `lib/campaign.js` | Moteur B comme alternative de rédaction | Contrôle de cohérence d'ensemble (couverture des messages, progression, redite entre campagnes) | `campaign-figures.test.mjs`, `series-figures.test.mjs`, `autopilot-duplicates.test.mjs` | **Continuité entre plusieurs publications** : aucune mesure (programme F, volet 5) |
### 8. Production
| Existe | Opérationnel | Expérimental | Absent | Testé | À démontrer |
|---|---|---|---|---|---|
| Rédaction (moteur A), 9 langues, retouche, variantes, contrôle des chiffres, contrôle des consignes, contrôle de forme, visuels, kit vidéo | Moteur A, `figureCheck`, `consigneRules`, `score` | Moteurs B/B2/B2b ; conseiller (vérificateur indépendant) | Garantie d'absence d'invention | E4 (moteur A, fiches complètes : **0,3 élément/post**) ; `figure-check.test.mjs` ; `consigne-rules.test.mjs` ; `scoring-page.test.mjs` ; mesure interne 13/18 sur briefs incomplets | **Réplication E4** sur la version actuelle, **briefs incomplets** inclus ; **documents réels** |
### 9. Pilotage
| Existe | Opérationnel | Expérimental | Absent | Testé | À démontrer |
|---|---|---|---|---|---|
| Calendrier, kanban, programmation, validation client par lien, publication, équipe/clients, rapports, MCP (brouillons) | Largement | Publication autonome du copilote (opt-in, désactivée par défaut, retirée aux comptes clients d'agence) ; Instagram/Facebook (revue Meta) | — | `agences.test.mjs`, `agency-*.test.mjs`, `security-ownership.test.mjs`, banc d'isolation phase 2 B | **Valeur économique** (productivité, rentabilité) : aucune donnée |
### 10. Évaluation et apprentissage
| Existe | Opérationnel | Expérimental | Absent | Testé | À démontrer |
|---|---|---|---|---|---|
| Apprentissage sur accepté/ignoré (lissage bayésien) ; instantanés J+1/J+7 ; coach (≥ 8 posts, niveau de confiance) ; créneau conseillé ; constats de performance | Coach, créneaux | Constats de performance (`PERFORMANCE_INSIGHTS`) ; stats personnelles soumises à approbation LinkedIn | Boucle résultats → angles ; mesure d'impact business | `coach.test.mjs`, `performance-*.test.mjs`, `learning-frozen.test.mjs` | Tout ce qui relie résultats et choix d'angles (écart **moyen à fort**) ; le code lui-même écrit que ce n'est pas un modèle d'engagement |

## 3. Lecture synthétique
| Étape | Statut global | Preuve |
|---|---|---|
| 1 Contexte | Partielle (reçoit, ne comprend pas) | Code |
| 2 Enjeux | Faible | — |
| 3 Publics | Faible (et notation de personnes bloquée) | Code |
| 4 Objectifs | **Non couverte** | Code |
| 5 Orientation stratégique | Partielle (pistes argumentées) | Code + interne |
| 6 Messages | **Non couverte** (piliers ≠ messages) | Code |
| 7 Conception | Partielle, mécanique solide | Code + tests |
| 8 Production | **Couverte** ; invention résiduelle | Tests + E4 + interne |
| 9 Pilotage | **Couverte** | Tests + banc |
| 10 Évaluation/apprentissage | Partielle (faible) | Code + tests |
**Fort sur 7 à 9, faible sur 1 à 6 et 10.** Les étapes 1 à 6 correspondent exactement à ce que la marque appelle « intelligence » ; c'est la raison pour laquelle le positionnement doit distinguer le territoire de marque (communication), la proposition de valeur commerciale (production et pilotage fondés sur vos connaissances), les capacités actuelles (ce tableau) et les ambitions futures.

## 4. Écarts avec les besoins marketing transmis
Voir la matrice du document E (agences, consultants, directions de la communication). Résumé : les besoins prioritaires supposés des agences (capitalisation de la connaissance client, continuité conseil → production, singularité, collaboration, rentabilité) sont **couverts à des degrés très différents** — collaboration et production oui ; continuité conseil → production seulement par l'import de brief et le plan validé ; capitalisation partielle (sources par client, pas de bibliothèque de preuves) ; rentabilité **aucune donnée**.

## 5. Limites de cette analyse
Aucun nouveau texte n'a été généré (aucune clé IA ici). Les mesures citées sont celles du dépôt : un juge IA, 18 à 24 textes par version, dérive de barème de −3,3 points, test des signes p ≈ 0,63. **Des repères, pas des preuves.**
