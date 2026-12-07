# L — Protocoles expérimentaux E5–E9 et P, critères de décision, budgets estimés

**Statut : PROPOSITION. Aucune génération, aucun appel à une clé IA, aucun recrutement n'a eu lieu.** Numérotation conservée (E5 à E9, P) ; priorité élevée : **E5, E6, E7, P** ; E8 et E9 ensuite. E4 reste intact (`docs/e4-chiffres/`). Ce document complète le document F ; il ne le remplace pas.

## 0. Règles communes (reprises d'E4, durcies)
1. Protocole, grilles, règles de décision et version testée (commit, moteur, modèle, date) **figés et empreintes SHA-256 publiées avant** toute génération.
2. **Au moins un classeur indépendant** de l'équipe produit, et un second sur un échantillon pour mesurer les désaccords (limite principale d'E4). Textes anonymisés, ordre mélangé, clé ouverte seulement après classement.
3. **Comparaison équitable** : le comparateur reçoit exactement les mêmes informations que Vercéa (mêmes fiches, mêmes sources, mêmes consignes de voix, même longueur), écrites dans une consigne rédigée par quelqu'un qui ne connaît pas les prompts de Vercéa ; modèle comparateur et consigne publiés ; le comparateur est lancé à la même date.
4. Une génération par cas, sans sélection ; les variations (E5) se font en répétitions annoncées à l'avance.
5. Résultats défavorables publiés tels quels. Aucune modification du moteur, des fichiers gelés ni des moteurs A, B, B2, B2b pendant un volet.
6. Plafonds de dépense : `lib/aiLedger.js` (phase 2 E) ; comptes de test isolés (`docs/phase2/D-comptes-de-test.md`).

## 1. Cinq dimensions à ne jamais mélanger
| Dimension | Question | Volets | Instrument | Nature |
|---|---|---|---|---|
| Qualité rédactionnelle | Le texte est-il clair, bien construit, publiable ? | E5, E6, E8, E9 | Grille 1–5 par critère (clarté, structure, registre, rythme), notée à l'aveugle | Jugement humain |
| Fiabilité factuelle | Chaque fait vient-il de la source ? | E5, E6 | Relevé fait par fait (codes F/D/I/X comme E4) | Comptage |
| Fidélité à l'identité | Cela sonne-t-il comme l'auteur, respecte-t-il ses consignes ? | E8 | Test de reconnaissance + conformité aux `consigneRules` | Test + règles |
| Pertinence éditoriale | Le sujet et l'angle sont-ils bons pour **ce** professionnel, maintenant ? | E7, E9 | Grille 1–5 (adéquation à la cible, au pilier, au vécu, redite) | Jugement humain |
| Pertinence stratégique | Cela sert-il l'objectif de communication du professionnel ? | E7 (profils pilotes) ; P | Jugement **du professionnel concerné**, au regard de la stratégie qu'**il** a fournie | Jugement du propriétaire |
Aucune dimension n'est agrégée avec une autre dans une note unique. La stratégie reste fournie par le professionnel : on évalue l'exploitation, pas la construction.

## 2. E5 — Réplication d'E4 sur la version actuelle (priorité haute)
- **Question** : le résultat d'E4 (0,3 élément non supporté par post contre 2,4 à 2,8) tient-il sur la version actuelle, et sur des briefs **incomplets ou contradictoires** ?
- **Matériel** : 10 fiches fictives d'E4 (inchangées) ; 10 fiches incomplètes ou contradictoires (`docs/eval-editorial/briefs.json`, non modifié).
- **Conditions** : B (modèle généraliste + faits), C (Vercéa), D (modèle de Vercéa appelé directement), CN (consigne neutre). Fiches complètes : B, C, CN, D = 40 textes. Fiches incomplètes : B, C, D = 30 textes. Total 70 ; répétition ×2 annoncée = **140 textes**.
- **Mesures** : éléments non supportés par post (I+X+D), part de textes concernés, analyse de sensibilité conservée, signalement par le contrôle des chiffres (rappel/précision).
- **Décision (écrite avant)** : *tient* si Vercéa reste ≤ 1 élément par post et à ≥ 1,5 de B sur les deux jeux ; *dégradé* si l'écart passe sous 1 ou si Vercéa dépasse 1,5 ; *inversé* si Vercéa fait pire que B. Chaque issue a sa phrase publiée.
- **Juges** : classeur A indépendant (ne connaît pas les conditions) + classeur B sur 30 % des textes.
- **Version testée** : relevée par `scripts/prod-survey.sh` puis figée.

## 3. E6 — Documents professionnels réels autorisés (priorité haute)
- **Question** : fidélité sur de vrais documents (études, notes de mission anonymisées, livres blancs).
- **Matériel** : 10 à 20 documents de pilotes, **accord écrit** (usage, anonymisation, durée, droit de retrait, effacement après analyse) ; comptes de test isolés.
- **Conditions** : Vercéa (3 posts par document) et comparateur avec le même document (même consigne) = jusqu'à 120 textes.
- **Mesures** : relevé fait par fait contre le document source ; signalement des chiffres ; **appréciation du propriétaire** du document (fidélité perçue, publiable ou non).
- **Décision** : *acceptable* si ≤ 1 élément non supporté par post en moyenne et aucun chiffre inventé non signalé sur ≥ 90 % des posts ; sinon travail produit à ouvrir, pas de promesse.
- **Juges** : le propriétaire + un classeur indépendant.

## 4. E7 — Pertinence du raisonnement éditorial (priorité haute)
- **Question** : les sujets, angles et « pourquoi maintenant » proposés (étapes 5–6) sont-ils pertinents pour un professionnel, face à des alternatives équitables ?
- **Matériel** : 10 profils fictifs complets (cible, piliers, sources, historique) + 5 profils de pilotes consentants.
- **Conditions** : (1) Vercéa, copilote tel qu'en production ; (2) modèle généraliste recevant **le même dossier** et la même consigne (« propose 5 sujets avec angle et justification ») ; (3) **un communicant humain** pour 5 des 15 profils (témoin de référence).
- **Unité jugée** : une proposition (sujet + angle + justification) ; 5 par condition et par profil = jusqu'à 225 unités ; ordre mélangé, identifiants neutres, formats uniformisés (même gabarit visuel).
- **Jury** : 4 communicants indépendants (ni équipe produit, ni pilotes concernés), qui notent pertinence éditoriale (grille) ; pour les profils pilotes, le **propriétaire** note en plus la pertinence stratégique ; accord entre jurés (kappa pondéré ou écart moyen) publié.
- **Décision** : *supérieur* si Vercéa dépasse (2) d'au moins 0,5 point sur 5 avec accord entre jurés ≥ 0,4 et sans infériorité sur la redite ; *équivalent* si l'écart est < 0,3 ; *inférieur* sinon. Le témoin humain situe l'échelle, ne sert pas à « battre » un humain. Aucun usage commercial tant que le jury n'a pas été relu.
- **Risque** : volet le plus ambitieux ; ne jamais en tirer « stratégie » (horizon 2, non commercialisé).

## 5. E8 — Identité rédactionnelle (priorité normale)
- 3 à 5 pilotes ; pour chacun 5 posts réels anciens, 5 posts générés avec profil, 5 posts d'un modèle sans profil (même sujets). Test de reconnaissance à l'aveugle par 5 lecteurs indépendants (qui est l'auteur ?), conformité aux consignes explicites (`consigneRules`), appréciation de l'auteur.
- **Décision** : taux de reconnaissance au-dessus du hasard avec marge, et conformité aux consignes ≥ 95 % ; sinon pas de promesse de « voix ».

## 6. E9 — Continuité entre publications (priorité normale)
- 10 briefs fictifs × série de 6 posts × (Vercéa, comparateur) = 120 textes. Grille de cohérence écrite avant (messages couverts, redites, contradictions). Deux relecteurs indépendants ; anti-répétition automatique comparée à la relecture humaine.
- **Décision** : redites/contradictions par série ; pas de promesse de « cohérence » sans résultat.

## 7. P — Productivité et valeur économique (pilotes) (priorité haute)
- **Cohorte** : 10 à 20 participants (hypothèse de départ), segments agences / consultants / directions com PME-ETI B2B ; consentement écrit.
- **Avant** (2 semaines, sans l'outil) : relevé du temps passé à préparer, écrire, relire, programmer ; journal court ou chronomètre ; nombre de publications.
- **Pendant** (4 à 6 semaines) : mêmes relevés + mesures du produit (`GET /api/admin/pilot-metrics` : activation, délai de première valeur, validations, fréquence, rétention J7/J14, coût IA par participant) ; entretiens de 45 min en début et fin.
- **Mesure du gain** : temps par post publié avant/pendant, **déclaré et contrôlé** par les journaux d'usage ; le temps n'est jamais extrapolé à une économie annuelle sans cohorte suffisante.
- **Décision** : publier la médiane, l'étendue et le nombre de participants ; aucune promesse de gain tant que n < 10 ou si la dispersion contredit la moyenne ; les abandons sont rapportés.

## 8. Budgets estimés (HYPOTHÈSES à recaler)
**Hypothèses** : tarifs de `lib/aiPricing.js` (modèle de type Sonnet : 3 $ / 15 $ par million de jetons ; 1 $ ≈ 0,91 €) ; ≈ 6 000 jetons en entrée et 700 en sortie par texte (≈ 0,03 $) ; ≈ 15 000 et 2 000 par appel de copilote (≈ 0,075 $) ; marge de sécurité ×3 sur l'IA. **Le coût réel d'E4 n'est pas retrouvé dans le dépôt** : ces chiffres ne sont pas calibrés sur une facture. Taux horaire de relecture : **à fixer par vous** ; à titre d'illustration seulement, 50 €/h.
| Volet | Textes / appels | IA (avec ×3) | Humain (heures) | Humain illustratif à 50 €/h | Calendrier |
|---|---|---|---|---|---|
| E5 | 140 textes | ≈ 13 € | 48 h (rédaction protocole 8, classement 16 + 2ᵉ classeur 8, analyse et publication 16) | ≈ 2 400 € | 3 semaines |
| E6 | jusqu'à 120 textes | ≈ 11 € | 50 h (accords et conformité 6, relecture pilotes 20, classement 24) | ≈ 2 500 € | 4 à 6 semaines (accords) |
| E7 | ≈ 60 appels de copilote + 100 de comparateur | ≈ 25 € | ≈ 70 h (jury 4 × 11 h, témoin humain 5 h, analyse 21) | ≈ 3 500 € | 4 semaines |
| E8 | ≈ 75 textes | ≈ 7 € | 25 h | ≈ 1 250 € | 3 semaines (après pilotes) |
| E9 | 120 textes | ≈ 11 € | 36 h | ≈ 1 800 € | 3 semaines |
| P | 10 à 20 participants × 6 semaines ; ≈ 5 à 10 $ de coût IA par participant et par mois (hypothèse) | ≈ 150 à 300 € | ≈ 70 h (entretiens 30, support 20, analyse 20) | ≈ 3 500 € | 8 à 10 semaines |
**Lecture** : le coût IA est faible (≈ 200 à 400 € pour tout le programme, dont l'essentiel pour les pilotes) ; **le coût réel est humain** (≈ 300 h, soit de l'ordre de 15 000 € à 50 €/h si tout est valorisé). Recruter les juges et les pilotes est le chemin critique, pas la génération.

## 9. Ordre et dépendances
E5 (immédiat après autorisation) ∥ recrutement des pilotes (P) → E6 (accords) → E7 (juges recrutés pendant E5) → E8, E9 (avec les mêmes pilotes). Rien ne démarre sans votre autorisation écrite de génération, de budget et de juges.

## 10. Décisions demandées
Budget IA et taux horaire ; liste ou profil des jurés ; modèle comparateur pour E5/E7 ; modèle d'accord pour documents réels ; taille de cohorte ; autorisation de lancer E5 d'abord.
