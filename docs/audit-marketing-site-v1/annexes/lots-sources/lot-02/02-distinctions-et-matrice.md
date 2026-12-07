# Lot 02 — Distinctions, règles de rédaction et matrice promesses → preuves

Statut : recommandations. Inventaire détaillé : `01-inventaire-des-preuves.md`.

## 1. Cinq registres à ne jamais mélanger (plus un sixième à ne pas confondre)

| Registre | Question à laquelle il répond | Page | Nature | Ce qu'on peut dire | Ce qu'on ne dit pas |
|---|---|---|---|---|---|
| **1. Méthode de travail** | Qui fait quoi, à chaque étape ? | `/produit/methode` | Description (IA propose, code applique des règles fixes, vous décidez) | « À cette étape, le code fait X, l'IA fait Y » | Un résultat chiffré |
| **2. Vérification factuelle** | Un nombre du post figure-t-il dans mes informations ? | `/produit/verification` | Mécanisme à règles fixes, indicatif | « Les nombres absents de vos informations sont signalés » | « Vérifié », « garanti exact », un taux de détection |
| **3. Scoring** | La mise en forme est-elle bien construite ? | `/scoring` | 7 critères, mêmes règles, même note | « Note de mise en forme reproductible » | Prévision de vues, jugement du fond, qualité éditoriale |
| **4. Résultats expérimentaux** | Qu'avons-nous mesuré, dans quelles conditions ? | `/preuves`, `/preuves/test-e4` | Expériences datées, avec limites | « Dans notre test… » | Toute extension hors du périmètre (autre modèle, vrais documents, autre date) |
| **5. Futurs résultats commerciaux** | Que gagne un client réel (temps, marge, qualité) ? | *(aucune page, travaux futurs)* | À produire (pilote) | Rien aujourd'hui | Tout chiffre : aucun n'existe |

**Sixième registre, à ne pas confondre avec 2 et 3 : l'intelligence éditoriale.** Elle désigne ce que l'IA fait de la matière : angle, fidélité à la voix de la marque, recommandations argumentées. Elle est **interprétative**, **non vérifiée par le code**, et son évaluation (P8) est **interne, un seul juge IA, non publiée**. Ni la vérification (qui regarde des nombres) ni le scoring (qui regarde la forme) ne la couvrent : *un post peut être bien construit (scoring 100), sans chiffre douteux (vérification muette) et pourtant mal choisi ou mal orienté.* Cette phrase, ou son équivalent, doit figurer sur `/scoring` ou `/produit/methode` (elle y existe déjà en partie : « un chiffre inventé peut obtenir 100 sur 100 »).

## 2. Règles de non-élargissement (à appliquer à chaque mise à jour de preuve)

- **R1. Un résultat ne se cite qu'avec son périmètre** : « dans notre test, 10 sujets fictifs, une génération par cas ». Jamais « Vercéa invente moins ».
- **R2. P1 et P2 se citent ensemble.** L'écart C – B est de 2,5 ou de 1,5 selon la façon de compter ; la page E4 le dit déjà, tout argumentaire doit le dire aussi.
- **R3. Le produit s'appelait LinkeePost au moment d'E4** : toute citation garde la mention (« alors LinkeePost »), comme la page actuelle.
- **R4. E4 ne dit rien des briefs incomplets ou contradictoires.** P8 (interne) a relevé des inventions bloquantes dans 13 textes sur 18 sur ce type de briefs. Aucun argumentaire ne doit laisser croire qu'E4 couvre ce cas.
- **R5. Les brouillons (P5, P6, P8, P9) ne sont ni cités, ni résumés, ni arrondis.** « 78 sur 112 » n'existe pas publiquement.
- **R6. Un contrôle « indicatif » reste « indicatif »** : on n'écrit pas « fiable », « garanti », « vérifie ».
- **R7. Une preuve non produite est « travail futur »**, avec un libellé unique et visible, jamais présentée comme un résultat, ni par un chiffre, ni par une jauge, ni par une case vide qui ressemblerait à un score.

## 3. Matrice promesses → preuves

Légende de niveau : **A** résultat expérimental publié · **B** mécanisme documenté publiquement (code et tests) · **C** documenté en interne, non publié · **D** aucune preuve.

| # | Promesse commerciale (où elle figure) | Preuve disponible | Niveau | Écart et action |
|---|---|---|---|---|
| 1 | « Vos sources, vos consignes, votre voix » (accueil) | P8 (fidélité à la marque, interne) ; P9 (non produite) | C | Pas de preuve publique de la voix. Travail futur : preuve éditoriale (voir `03`) |
| 2 | Les nombres absents de vos informations sont signalés avant publication (accueil, produit, vérification) | P4 (mécanisme, code, 5 tests) | B | Le mécanisme est documenté ; **l'efficacité n'est pas publiée** (P5 brouillon) |
| 3 | Le contrôle signale aussi les écarts à vos consignes explicites : émojis, hashtags, tutoiement, longueur (accueil) | Code `consigneRules.js`, 20 tests ; P6 brouillon | B/C | Documenté sur `/produit/methode` ; mesure non publiée |
| 4 | Dans notre test, un modèle généraliste invente beaucoup plus que Vercéa (accueil, preuves, à propos) | P1, P2 | A | À conserver tel quel ; respecter R1 à R4 |
| 5 | « Fournir les faits réduit l'invention, sans la supprimer » (E4) | P1 (6,5 → 2,8) | A | Conclusion déjà bornée |
| 6 | Une note de forme reproductible (`/scoring`) | P7 (règles fixes, tests de cohérence page/code) | B | Aucune corrélation avec les résultats : et la page le dit |
| 7 | Une note qui ne prédit ni vues ni réactions | P7 | B | Promesse négative, cohérente |
| 8 | Rien n'est retenu sans votre clic ; un fait n'est gardé que si tous ses nombres figurent dans la source (méthode) | `docs/site/fonctionnement-faits-verifies.md`, code `factIsGrounded` et `normalizeFacts` (`lib/knowledgeText.js`) | B | **Je n'ai trouvé aucun test qui nomme `factIsGrounded`** : à vérifier, et à écrire si absent, avant de faire de cette promesse un argument |
| 9 | Vous tranchez : rien n'est modifié en silence (méthode) | Code et description | B | Exception documentée : pilote automatique |
| 10 | Les sources utilisées sont montrées à côté du post (méthode) | P3 (correction) | A/B | Correction déjà publiée, ne pas contredire |
| 11 | Recommandations argumentées, copilote (produit, accueil lot 01) | Évaluation F2 (`docs/phase2/F-intelligence-editoriale/`), P8 | C | Aucune preuve publique ; étiquette « En test » à conserver |
| 12 | Cloisonnement entre clients (agences) | P10 | C | Preuve d'ingénierie interne ; publiable comme « test au banc » après relecture |
| 13 | Gain de temps, rentabilité pour une agence ou un dirigeant (lot 01) | Aucune | **D** | **Ne pas affirmer.** Travail futur : preuve économique (pilote) |
| 14 | Qualité éditoriale, pertinence stratégique des posts | P8 (interne, un juge IA) ; F2 : « non couverte » pour la pertinence stratégique | C/D | Ne pas affirmer |
| 15 | Fonctionne sur de vrais documents (sources, dépôt) | Aucune expérience sur documents réels | **D** | Travail futur : preuve factuelle sur documents réels |
| 16 | Aucune promesse de portée, de vues, de conformité LinkedIn | Cohérent avec P7, P1 | — | Conserver, c'est une règle de marque |

Lecture : **seules les promesses 4, 5 et 10 reposent sur un résultat publié.** Les promesses 2, 3, 6 à 9 reposent sur un mécanisme documenté. Les promesses 1, 11, 12, 14 reposent sur des documents internes. Les promesses 13 et 15 n'ont aucune preuve : **elles ne doivent pas être faites**.

## 4. Traçabilité : comment on la maintient
- Un identifiant par preuve (P1…) et par promesse (numéro de la matrice), repris dans chaque fiche, page et article.
- Chaque nombre affiché sur une page de preuve a sa source dans le dépôt, contrôlée par un test (c'est déjà le cas pour E4 avec `scripts/preuves-e4.test.mjs` et pour le scoring avec `scripts/scoring-page.test.mjs`) ; la même règle s'appliquera à toute nouvelle preuve.
- Une promesse nouvelle sur le site n'est publiée qu'avec une ligne de matrice et un niveau A à C (le niveau D bloque).
