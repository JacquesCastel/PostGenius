# F — Programme expérimental complémentaire (PROPOSITION ; aucun résultat n'existe)

**Statut : travaux futurs. Rien n'est lancé, aucune génération n'est faite, aucune clé IA n'est utilisée.** Ces travaux ne doivent jamais être présentés comme des résultats disponibles ; tant qu'un volet n'est pas exécuté et relu, il se dit « travail futur » (règle R7 du Lot 02).

## 0. Principes
1. **E4 est conservé intégralement** : protocole, textes, grille, résultats (y compris la sensibilité), historique, empreintes, limites, mention « alors LinkeePost ». Aucun fichier de `docs/e4-chiffres/` n'est modifié ; les nouvelles expériences ont **leurs propres dossiers et leurs propres numéros** (E5, E6…).
2. **Trois natures de preuve, toujours séparées** (pas de transfert de l'une à l'autre) :
   | Nature | Exemple | Ce qu'elle autorise à dire |
   |---|---|---|
   | **Résultat expérimental** | E4, E5, E6… | « Dans notre test, dans ces conditions… » |
   | **Mécanisme déterministe** | contrôle des chiffres, contrôle de forme, contrôle des consignes | « Le code applique ces règles ; en voici les limites » |
   | **Preuve économique** | pilotes (temps, coûts, valeur perçue) | « Chez les participants du pilote, nous avons mesuré… » |
3. Protocole **écrit et figé avant** toute génération (date, empreinte SHA-256 publiée), comme E4. Anonymisation avant classement. Règles de décision lues avant ouverture de la clé.
4. **Juges indépendants** : E4 avait un seul classeur qui connaissait le dispositif ; chaque nouveau volet prévoit au moins une relecture humaine indépendante de l'équipe produit (limite principale d'E4).
5. Aucune modification du moteur pendant un volet ; la **version testée** (commit, moteur, modèle, date) est figée et publiée.
6. Aucune génération sans votre autorisation (coût IA : plafonds de dépense de la phase 2 E, `lib/aiLedger.js`) ; les comptes de test sont isolés (`docs/phase2/D-comptes-de-test.md`).

## 1. Les six volets
| Volet | Question | Matériel | Version testée | Mesures | Juges | Dépend de |
|---|---|---|---|---|---|---|
| **E5 — Réplication d'E4** | Le résultat d'E4 tient-il sur la **version actuelle** ? Et sur des briefs **complets et incomplets** ? | Les 10 fiches fictives d'E4 (complètes) + une série de fiches **volontairement incomplètes ou contradictoires** (reprendre les briefs `docs/eval-editorial/briefs.json`, non modifiés) | Moteur et modèle **en production** (à relever par `prod-survey.sh`), figés ; profil neutre comme E4 | Même critère principal qu'E4 (éléments non supportés par post), mêmes 11 règles de comptage ; sensibilité publiée avec le principal | 1 classeur + 1 relecteur indépendant ; accord inter-juges publié | Autorisation de génération ; relevé de production |
| **E6 — Documents professionnels réels autorisés** | Le produit reste-t-il fidèle à des **vrais documents** (études, notes de mission anonymisées, livres blancs) ? | 10 à 20 documents fournis par des pilotes **avec accord écrit** (usage, anonymisation, durée de conservation, droit de retrait) | Version figée | Faits relevés dans le post vs source ; chiffres et noms ; contrôle des chiffres : signalements vrais/faux ; taux de rejet par l'auteur | Auteur du document + relecteur indépendant | Pilotes ; accords écrits ; **aucune donnée réelle sans autorisation** |
| **E7 — Pertinence du raisonnement éditorial** | Les « pourquoi maintenant » et les angles proposés (étapes 5–6) sont-ils pertinents pour un professionnel ? | Recommandations produites pour des profils fictifs **et** pour des profils pilotes consentants | Version figée, copilote selon drapeau relevé | Notation à l'aveugle par des communicants (grille : pertinence, originalité, risque de redite, fondement factuel) ; comparaison avec un modèle généraliste appelé directement (même contexte) | ≥ 3 professionnels de la communication indépendants | Recrutement de juges ; c'est le volet qui comble « non couverte » (F2 n°9) **seulement pour la mesure, pas pour la promesse** |
| **E8 — Identité rédactionnelle** | Un lecteur averti reconnaît-il la voix d'une marque/personne parmi des textes concurrents ? | Pour 3 à 5 pilotes consentants : 5 posts réels anciens ; textes générés ; textes d'un modèle sans profil | Version figée | Test de reconnaissance à l'aveugle ; conformité aux consignes explicites (`consigneRules`) ; appréciation de l'auteur | Auteur + lecteurs indépendants | Consentement ; fournit la preuve manquante de « à votre voix » (N17) |
| **E9 — Continuité entre publications** | Une série de 4 à 8 posts reste-t-elle cohérente (messages couverts, progression, pas de redite) ? | Campagnes sur briefs fictifs puis pilotes ; plan validé | Version figée | Grille de cohérence écrite avant (couverture des messages du brief, redites, contradictions entre posts) ; anti-répétition automatique vs relecture humaine | 2 relecteurs indépendants | Définir la grille ; aucune promesse avant résultat |
| **P — Productivité et valeur économique (pilotes)** | Qu'est-ce que le produit change pour un pilote (temps, validations, coût, valeur perçue) ? | **10 à 20 participants** (hypothèse de départ, phase 2 G) ; `GET /api/admin/pilot-metrics` ; entretiens | Version figée au début du pilote | Activation, délai de première valeur, validations, fréquence, rétention J7/J14, **coût IA par participant** (déjà mesurés) ; **temps** et **valeur perçue** par entretien (non mesurés aujourd'hui) | Entretiens, pas de juge IA | Pilote lancé (décision distincte) ; registre RGPD (T9) |

## 2. Ordre proposé [R]
1. **E5** d'abord : il protège la preuve la plus visible (E4) contre la dérive de version et traite la tension « 0,3 par post » / « 13 textes sur 18 sur briefs incomplets ». Coût IA estimable à partir d'E4 (70 générations) : **à estimer avec vous**, non chiffré ici.
2. **Pilote (P)** en parallèle : seul chemin vers la valeur économique et le seul qui confirme les hypothèses marketing (entretiens).
3. **E6** dès que 2–3 pilotes autorisent des documents.
4. **E8** et **E9** avec les mêmes pilotes.
5. **E7** : plus lourd (juges professionnels) et touche la zone la plus ambitieuse ; à lancer seulement si la proposition de valeur insiste sur le raisonnement éditorial.

## 3. Ce qui reste interdit tant que les volets ne sont pas relus
Citer P5 (« 78 sur 112 ») et P6 (« 28 sur 31 ») ; écrire « Vercéa invente peu » sans périmètre ; promettre un gain de temps, une marge, une qualité éditoriale ou une pertinence stratégique ; présenter un scénario de démonstration comme un résultat.

## 4. Publication des résultats (quand ils existent)
Une fiche preuve par volet (modèle du Lot 02 §3) : question, protocole et empreinte, version testée, données, résultats **y compris défavorables**, limites, « ce que ça ne permet pas de conclure ». Niveaux A–D mis à jour dans la matrice promesses → preuves ; `/preuves` ajoute la famille correspondante ; aucun résultat n'est publié avant relecture par vous.

## 5. Risques du programme
Coûts IA ; consentements et conservation des documents réels (RGPD) ; biais de sélection des pilotes ; résultat défavorable (à publier tel quel) ; changement de version en cours de volet (gel obligatoire) ; confusion entre résultats et mécanismes.

## 6. Décisions à prendre [D]
Ordre et périmètre ; budget IA ; qui relit (juges indépendants) ; modèle d'accord pour documents réels ; lancement du pilote ; publication des défavorables.
