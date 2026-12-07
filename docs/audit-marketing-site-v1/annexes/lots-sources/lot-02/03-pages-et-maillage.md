# Lot 02 — Pages, quatre familles de preuves et maillage

Statut : **propositions à valider avant implémentation.** Wireframes : `wireframes.html`. Contraintes : aucune URL modifiée, résultats existants inchangés, charte existante, tarifs non touchés, aucun déploiement.

## 1. Les cinq pages : rôle, conservation, retouches minimales

| Page | Registre | Rôle | À conserver tel quel | Retouches proposées (aucune sur un résultat) |
|---|---|---|---|---|
| `/produit/methode` | 1. Méthode | Qui fait quoi, étape par étape | Toute la structure IA / Code / Vous ; les étiquettes « En test » | (a) En-tête « Ce que cette page est : la méthode, pas une mesure » ; (b) pour chaque contrôle, lien vers sa page de registre (vérification, scoring) et vers la preuve s'il y en a une ; (c) la phrase de distinction avec l'intelligence éditoriale (§2 de `02`) |
| `/produit/verification` | 2. Vérification | Ce que le contrôle fait et ne fait pas | Exemple fictif « 37 % », « ce qu'il ne fait pas », bloc sur les empreintes | (a) Encart « Combien le contrôle en trouve-t-il ? Pas encore mesuré publiquement » **uniquement** si vous voulez le dire (voir A3) ; (b) lien vers la correction publiée et vers E4 ; (c) renvoi vers le scoring et l'intelligence éditoriale pour les distinguer |
| `/scoring` | 3. Scoring | Forme, règles fixes | Les 7 critères, l'exemple fictif, « ce que la note ne dit pas » | (a) Phrase de distinction avec la vérification (existe) et avec l'intelligence éditoriale (à ajouter) ; (b) lien vers l'article « note du post » |
| `/preuves` | 4. Résultats | Hub des preuves | « Notre manière de prouver » (4 principes), carte E4, « ce qu'on publie / ce qu'on n'y met pas » | **Enrichissement en quatre familles** (§2), E4 déplacée sous « Preuves factuelles » sans en changer un mot |
| `/preuves/test-e4` | 4. Résultats | Test E4 | **Intégralité** : graphique, tableau des types, « ce que cela dit », « ce que les résultats autorisent à écrire », « ce qui ne nous avantage pas », méthode datée, dispositifs, « ce que ce test ne dit pas », liens | (a) En tête, une ligne « Preuve P1 · Famille : factuelle · périmètre : 10 sujets fictifs » ; (b) un encart « Ce que ce test ne couvre pas : briefs incomplets ou contradictoires » (voir A2) ; (c) liens « À lire ensuite » vers verification et correction. Aucun chiffre, aucune phrase d'origine retouchée |

## 2. `/preuves` : quatre familles

Principe : **chaque famille a une carte de présentation, une liste de preuves publiées et une liste de travaux futurs.** Les travaux futurs sont visuellement distincts (pointillés, étiquette « Travail futur — pas un résultat »), n'ont ni chiffre, ni jauge, ni date de résultat.

| Famille | Ce qu'elle démontre | Aujourd'hui | Travaux futurs possibles (à décider) |
|---|---|---|---|
| **Factuelles** | Les faits du post viennent de vos sources ; ce qui n'en vient pas est signalé | **P1 et P2 (E4)**, P3 (correction), P4 (mécanisme) | Mesure de « Chiffres à vérifier » validée (P5) ; test sur **documents réels** ; second classeur indépendant ; extension aux noms propres et aux citations |
| **Intellectuelles** | L'outil comprend un positionnement et raisonne dessus (angle, cohérence, détection de contradictions) | Aucune publiée (P8 interne, P9 non produite) | Démonstration éditoriale authentique avec le gel déjà prévu ; évaluation avec **évaluateurs humains** ; test de détection des briefs incomplets et contradictoires |
| **Éditoriales** | La voix et la forme : fidélité à la marque, respect des consignes, qualité de forme | P7 (mécanisme du scoring) | Mesure du contrôle des consignes validée (P6) ; évaluation de la fidélité à la voix par lecteurs humains |
| **Économiques** | Ce que cela change pour un client : temps, coût, marge | **Aucune** | **Pilote** : indicateurs de `/api/admin/pilot-metrics` (déjà prêts), temps de relecture mesuré, coût IA par client (registre des appels IA) ; **rien n'est publié avant qu'il y ait des clients réels et leur accord écrit** |

*(Définition des quatre familles : proposition de ma part d'après votre brief, à confirmer, notamment « intellectuelles ».)*

**Règle d'ordre** : les familles ne sont jamais présentées comme un même niveau de maturité. Une famille sans preuve publiée affiche son titre, sa question, et « Aucune preuve publiée pour l'instant », jamais un contenu rassurant.

## 3. Maillage

```
Pages commerciales (accueil, produit, agences, tarifs)
   │ renvoient uniquement vers ─────────────────────────┐
   ▼                                                     ▼
Méthode  ──►  Vérification   Scoring        /preuves (hub, 4 familles)
(1)           (2)            (3)               │
   │            │              │              ▼
   └────────────┴──────┬───────┘        /preuves/test-e4 (P1, P2)
                       ▼                      │
              Articles associés ◄─────────────┘
```

| De | Vers | Pourquoi |
|---|---|---|
| Accueil, Produit | `/produit/methode` ; `/preuves` | Ouvrir la preuve depuis la promesse |
| `/produit/methode` | `/produit/verification`, `/scoring`, `/preuves/test-e4` | Chaque contrôle renvoie à son registre et à sa preuve |
| `/produit/verification` | `/preuves/test-e4`, article « Correction », `/scoring` | « Ce que le test dit » et « ce que la correction a rectifié » |
| `/scoring` | `/produit/verification`, article « note du post » | Distinguer forme et fond |
| `/preuves` | Les quatre familles ; `/preuves/test-e4` ; les articles de la famille | Hub unique |
| `/preuves/test-e4` | `/produit/verification`, article « Correction », `/preuves` | Éviter qu'un résultat soit lu sans sa limite |
| Agences | `/produit/methode`, `/preuves` (pas de chiffre d'agence) | Pas de preuve économique inventée |

Les liens vers une page fermée par un interrupteur ne sont pas affichés (règle existante).

### Les cinq articles associés
(La publication réelle est dans la base ; ce sont les textes sources de `outputs/` qui sont lus.)

| Article | Source | Rôle dans le maillage | Point à vérifier avant lien |
|---|---|---|---|
| Test : une IA invente-t-elle des faits ? (P1) | `outputs/blog-10-chiffres-inventes-posts-linkedin-ia-test.md` | Version longue d'E4 | Cohérence des chiffres avec `/preuves/test-e4` (déjà testée par `scripts/e4-blog.test.mjs`) |
| Correction : ce que fait le contrôle des chiffres (P3) | `outputs/blog-correction-controle-des-chiffres.md` | Traçabilité de la correction | Date : écrite le 11 nov., corrigée le 12 nov., publication demandée le 16 nov. 2026 |
| Publier sans rien inventer : appuyer ses posts sur ses propres faits | `outputs/blog-7-posts-linkedin-sans-inventer.md` | Famille factuelle, pédagogie | Ne contient aucun chiffre de preuve : OK ; vérifier qu'elle ne promet pas « sans rien inventer » au sens absolu (le titre promet « sans rien inventer » : formulation à confronter à R6) |
| Valorisation des connaissances disponibles | **À confirmer** : je pense à « Pourquoi vos posts LinkedIn doivent partir de ce que vous savez » (`scripts/publish-blog-matiere-voix-memoire.mjs`, publié ou en brouillon selon la base) ; autre candidat : « 12 sujets que vous avez déjà sous la main » | Famille factuelle et éditoriale | Quel article visez-vous ? |
| Note du post | `scripts/publish-blog-score.mjs` ; `outputs/blog-score-engagement.md` | Registre 3 (scoring) | Titre actuel : « Le contrôle de forme : ce que la note dit de votre post LinkedIn, et ce qu'elle ne dit pas » |

## 4. Rendre les preuves mobilisables par les futurs argumentaires

Une **fiche preuve** standard (réutilisable par une page, un article ou un argumentaire commercial) :

1. Identifiant (P1…) et titre
2. **Phrase défendable** (la seule formulation autorisée, avec son périmètre)
3. **Chiffre clé** + lien vers sa source
4. **Ce qu'on ne peut pas en dire** (la limite, au même niveau que le chiffre)
5. Version du produit testée, date
6. Famille et registre
7. Liens : page de preuve, jeu de données, annexe

Chaque fiche est un bloc de données unique (le modèle suit `lib/e4Page.js`, dont chaque valeur est contrôlée par un test contre le compte rendu). Un argumentaire n'utilise **que** la « phrase défendable » et ne cite jamais un chiffre sans la limite. Cette règle est ce qui rend les preuves « facilement mobilisables » sans les élargir.

## 5. Arbitrages (à trancher avant implémentation)
- **A1. Visibilité actuelle des pages de preuve** : `SITE_PREUVES` est-il ouvert en production ? Sinon, l'enrichissement n'est visible qu'à l'ouverture.
- **A2. Encart « briefs incomplets » sur la page E4** : le dire (cohérent avec votre principe « publier aussi ce qui ne nous avantage pas », mais P8 est un brouillon interne) ou seulement l'écrire dans les limites de la page ? Ma recommandation : une phrase de périmètre, **sans** chiffre de P8.
- **A3. Dire publiquement que l'efficacité de « Chiffres à vérifier » n'est pas encore mesurée** : honnête et cohérent avec la correction, mais c'est un aveu nouveau. Ma recommandation : oui, en une phrase, jusqu'à ce que P5 soit validé.
- **A4. Définition des quatre familles**, en particulier « intellectuelles ».
- **A5. Quelles preuves futures lancer d'abord** : mon ordre de priorité est (1) second classeur indépendant pour E4, (2) validation de P5 et P6, (3) pilote pour les preuves économiques.
- **A6. Quel est l'article « Valorisation des connaissances disponibles » ?**
- **A7. Nom du produit dans les preuves** : conserver « alors LinkeePost » (recommandé) ; décision déjà prise le 10 novembre pour le texte E4.

## 6. Critères d'acceptation : où ils sont tenus
| Critère | Comment |
|---|---|
| Aucune modification non justifiée des résultats | E4 repris à l'identique ; ajouts limités à des liens, une ligne d'identification et un encart de périmètre |
| Aucun chiffre inventé | Tout chiffre de ce lot est cité de sa source (`01`) ; les travaux futurs n'ont aucun chiffre |
| Distinction vérification / scoring / intelligence éditoriale | `02` §1 ; phrases de distinction sur trois pages |
| Conservation des URLs | Aucune page créée ni renommée ; `/preuves` enrichie sur place |
| Traçabilité des promesses | Matrice (`02` §3), identifiants, test par nombre affiché |
| Mobilisation commerciale | Fiche preuve standard (§4) |
