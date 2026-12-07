# L2 — Protocoles expérimentaux ajustés (E5, E7, P) — PROPOSITION, aucune génération avant validation finale

Remplace les paragraphes E5/E7/P de L. E6 reste conditionné à des documents réels disponibles et autorisés par écrit. Les seuils et plafonds de la décision D5 sont repris ; les ajustements sont justifiés par le dimensionnement.
Convention : « h » = heures humaines ; coût IA estimé avec `lib/aiPricing.js` (Sonnet : 3 $ / 15 $ par million de tokens ; ≈ 0,02–0,03 € par post de 3 000 tokens entrants et 1 000 sortants).

## 0. Conditions communes
1. **Vague 0 exploratoire** avant le programme complet : elle teste le protocole (grille, temps réel de relecture, accord entre évaluateurs), pas l'hypothèse. Ses résultats ne sont jamais agrégés aux résultats finaux.
2. **Gel avant lancement** : briefs, grille, seuils, règle d'analyse et plafonds sont consignés dans un fichier daté et commités avant toute génération. Aucun changement après les premières données (sinon l'essai est invalidé et refait).
3. **Verdict à trois issues** (succès / échec / non concluant) fixé par des règles écrites ci-dessous, appliquées mécaniquement.
4. **Aucune génération expérimentale** sans : protocole gelé, budget validé, validation finale écrite de Jacques. Les moteurs A/B/B2/B2b ne sont pas modifiés ; les essais n'utilisent que le produit tel quel.
5. **Journal de consommation** : relevé du coût IA réel après chaque vague ; arrêt si 80 % du plafond est atteint.
6. Statistiques : intervalles de Wilson à 95 % pour les proportions ; accord entre évaluateurs par κ de Cohen (2 évaluateurs) ou α de Krippendorff (3 et plus) ; **seuil d'accord** : κ ou α ≥ 0,60, sinon l'essai est non concluant sur la dimension concernée.

---

## E5 — Fiabilité factuelle (plafond 25 h, 20 €)
**Question** : le texte produit s'en tient-il aux faits fournis ? (Méthodologie historique d'E4 conservée pour la comparaison prudente : mêmes catégories d'affirmations, mêmes consignes de relecture, mêmes règles de comptage.)

**Matériel** : briefs de trois types, en nombre égal : **complets** (tous les faits nécessaires), **incomplets** (faits manquants : le produit doit signaler ou s'abstenir), **contradictoires** (deux faits incompatibles : le produit doit le signaler). Faits de test fictifs ou rendus anonymes.

**Mesures** (par publication, puis agrégées) :
1. Nombre d'affirmations factuelles contrôlables et nombre d'affirmations non étayées.
2. Proportion de publications contenant au moins une invention.
3. Erreurs critiques (fait faux sur un chiffre, un nom, une date ou un engagement ; ou invention utilisable commercialement).
4. Capacité de détection : part des erreurs que le contrôle des chiffres signale (sensibilité).
5. Fausses alertes : signalements sans erreur réelle (précision, charge de relecture induite).

**Dimensionnement**
| | Vague 0 | Vague complète |
|---|---|---|
| Publications | 30 (10 par type de brief) | 120 (40 par type) |
| Affirmations contrôlables attendues | ≈ 240 | ≈ 960 |
| Évaluateurs | 2, double codage de tout | 2, double codage de 30 % puis un seul sur le reste après accord vérifié |
| Temps humain | ≈ 5 h (relecture 3 min/post × 2 évaluateurs, mise au point 2 h) | ≈ 17 h (relecture 120 × 3 min ≈ 6 h + double codage 36 × 3 min ≈ 2 h + préparation 5 h + analyse 4 h) |
| Coût IA | ≈ 1 € | ≈ 6 € (génération + contrôles) |
| Total | ≈ 5 h, 1 € | ≈ 17 h, 6 € ; marge de réserve 8 h et 13 € |
Les plafonds D5 (25 h, 20 €) sont tenus ; la marge couvre une seconde vague partielle.

**Règles de décision**
- **Succès** : proportion d'affirmations contrôlables correctement étayées ≥ 95 % (estimation ponctuelle) **et** borne basse de l'IC de Wilson ≥ 90 % **et** aucune erreur critique non détectée **et** accord entre évaluateurs ≥ 0,60.
- **Échec** : proportion < 90 %, ou au moins une erreur critique non détectée sur des briefs complets, ou plus de 15 % de publications avec invention.
- **Non concluant** : tout le reste, en particulier accord < 0,60, moins de 300 affirmations contrôlables analysables, ou borne basse entre 85 % et 90 %.
- **Lecture** : « aucune erreur critique » sur 120 publications signifie seulement qu'une fréquence supérieure à ≈ 2,5 % est improbable (règle des trois) ; ce n'est pas une garantie. Le seuil de 95 % est un objectif expérimental, jamais une promesse commerciale ni un chiffre publié sans ce contexte.
- Résultats rapportés séparément par type de brief (un bon score sur briefs complets ne couvre pas les briefs incomplets).

---

## E7 — Pertinence éditoriale (plafond 30 h, 40 €)
**Question** : à informations égales, les recommandations et textes de Vercéa sont-ils jugés meilleurs qu'un modèle généraliste ?

**Matériel** : modèle généraliste = même modèle sous-jacent (Sonnet) recevant exactement les mêmes informations (contexte, sources, brief), avec une consigne neutre et identique pour tous. Sorties anonymisées, ordre aléatoire, noms de produits retirés.

**Évaluateurs** : au moins 3 professionnels indépendants (communication ou rédaction), non liés à Wharf, sans accès à l'identité du système. Rémunération ou contrepartie à définir (hors plafond de 30 h si externes).

**Dimensions notées séparément** : qualité rédactionnelle, fiabilité factuelle, fidélité à l'identité, pertinence éditoriale, pertinence stratégique. Pour chaque paire : préférence (A / B / égalité) globale et par dimension, et « exploitable en l'état ? » (oui/non) par recommandation.

**Dimensionnement et ajustement justifié**
- Coût d'évaluation ≈ 4 min par paire et par évaluateur (5 dimensions) = 12 min par paire pour 3 évaluateurs.
- **Vague 0** : 20 paires (≈ 4 h d'évaluation + 3 h de préparation = 7 h ; ≈ 3 € IA) : calibrer la grille et mesurer l'accord.
- **Vague complète** : 60 paires (≈ 12 h d'évaluation + 6 h de préparation + 6 h d'analyse = 24 h ; ≈ 12 € IA). Marge ≈ 6 h.
- **Avertissement de puissance** : avec 60 paires, une préférence de 60 % a un intervalle de confiance à 95 % d'environ 47 % à 72 % : elle ne se distingue pas du hasard. Pour établir 60 % contre 50 % avec une puissance de 80 %, il faudrait ≈ 190 paires (≈ 38 h d'évaluation, au-dessus du plafond). La conception à 60 paires ne peut donc établir qu'une préférence **forte** (≥ ≈ 68 %). Deux options à trancher (décision D5b) : (a) garder 30 h, accepter qu'un résultat entre 60 et 67 % soit « non concluant, tendance favorable » ; (b) porter le plafond à ≈ 45 h pour ≈ 120 paires.

**Règles de décision** (égalités comptées dans le dénominateur, comme demandé)
- **Succès** : ≥ 70 % des recommandations jugées exploitables **et** préférence pour Vercéa ≥ 60 % des paires **et** borne basse de l'IC de Wilson de la préférence > 50 % **et** accord ≥ 0,60 (α de Krippendorff).
- **Échec** : préférence ≤ 50 % ou exploitable < 55 %.
- **Non concluant** : tout autre cas, en particulier préférence ≥ 60 % mais borne basse ≤ 50 %, ou accord < 0,60, ou plus de 30 % d'égalités.
- **Analyse obligatoire avant toute conclusion** : désaccords entre évaluateurs (paires où ils se partagent), égalités, résultat par dimension, sensibilité en retirant un évaluateur, vérification qu'aucune dimension ne tire seule le résultat.

---

## P — Programme pilote (plafond 40 h, 300 €)
**Objectif** : recruter 10 pilotes (priorité agences et consultants). Exploratoire : pas de test d'hypothèse ; critères descriptifs.

**Entonnoir mesuré séparément**
| Étape | Définition | Cible exploratoire |
|---|---|---|
| Recrutement | organisation ayant signé le cadre pilote | 10 |
| Activation | compte connecté, matière chargée, au moins 3 posts produits dans les 14 jours | ≥ 6 |
| Rétention | usage dans la dernière semaine de la période (4 semaines) | à rapporter |
| Parcours terminé | 4 semaines + mesure avant/pendant + entretien final | ≥ 5 |
| Valeur métier | temps de production avant vs pendant (déclaratif + journal d'usage), qualité des contenus (grille E7 allégée, relue par le pilote), fonctionnalités réellement utilisées, valeur perçue et disposition à payer (entretien) | à rapporter, sans extrapolation |

**Budget humain (≈ 4 h par pilote, 40 h)** : cadrage et intégration 45 min ; deux entretiens de 45 min ; suivi 30 min ; analyse 1 h 15 ; plus 6 h de préparation commune du cadre (consentement, grille d'entretien, mesure du temps). **Budget IA** : 30 € par pilote, imposé par le plafond de consommation (`lib/aiLedger.js`) ; la consommation réelle est relevée chaque semaine.

**Vague 0** : 3 pilotes « amis » pendant 2 semaines (≈ 10 h, ≈ 30 €) pour tester cadre, mesure du temps et entretiens ; non agrégés.

**Règles de lecture (pas de test statistique)**
- **Succès exploratoire** : ≥ 6 activés, ≥ 5 parcours terminés, et au moins 3 pilotes déclarant un usage récurrent volontaire.
- **Échec** : < 4 activés, ou abandon massif attribuable au produit (pas à la disponibilité).
- **Non concluant** : le reste, ou recrutement insuffisant (< 6 signés) : on ne tire alors aucune conclusion d'usage.
- Toute valeur de temps gagné est présentée avec sa méthode et son effectif (n ≤ 10) ; aucune généralisation ni argument commercial chiffré sans mention de ces limites.

**Prérequis avant tout accès pilote** : P0 déployé ; contenus corrigés ; vérifications D8 (sauvegardes, DPA, rétention) documentées ; cadre écrit : durée, finalité, données, droit de retrait, aucune promesse de résultat ; **aucune fonctionnalité désactivée n'est exposée**. Le recrutement (formulaire, liste de contacts) peut être préparé dès maintenant en parallèle de E5/E7 ; **l'accès au produit reste conditionné aux prérequis**.

---

## E6 — Documents réels
Inchangé : non lancé tant que des documents réels ne sont pas disponibles ET autorisés par écrit (donneur d'ordre, traitement, anonymisation, durée de conservation).

## Synthèse des budgets (hors évaluateurs externes éventuels)
| | Vague 0 | Vague complète | Plafond D5 |
|---|---|---|---|
| E5 | 5 h · 1 € | 17 h · 6 € | 25 h · 20 € |
| E7 | 7 h · 3 € | 24 h · 12 € | 30 h · 40 € |
| P | 10 h · 30 € | 40 h · 300 € | 40 h · 300 € |
Total vague 0 : ≈ 22 h, ≈ 34 €. Total complet : ≈ 81 h, ≈ 318 €. Rien n'est lancé sans votre validation finale.

## Décisions demandées
- D5a : valider le gel du protocole et les règles de décision ci-dessus (ou les ajuster avant gel).
- D5b : E7, conserver 30 h (résultat 60–67 % = non concluant) ou porter à ≈ 45 h pour ≈ 120 paires.
- D5c : modalités des évaluateurs externes (recrutement, contrepartie, indépendance) et du recrutement des pilotes.
