# Lot 02 — Inventaire des preuves disponibles

Statut : **inventaire et recommandations, rien n'est modifié sur le site, aucun résultat n'est retouché.** Tous les chiffres ci-dessous sont repris de leur source (indiquée) ; aucun n'est calculé ni arrondi ici.

## 0. Sources, et ce qui manque
- Lus : `lib/e4Page.js`, `app/preuves/**`, `app/produit/methode`, `app/produit/verification`, `app/scoring`, `docs/e4-chiffres/**`, `docs/consignes-mesure/`, `docs/eval-editorial/`, `docs/demo-editoriale/`, `docs/site/correction-controle-des-chiffres.md`, `docs/site/fonctionnement-faits-verifies.md`, `docs/phase2/`, les articles de `outputs/`.
- **Le prompt directeur Vercéa n'a pas été retrouvé** (ni dans le dépôt, ni dans Notion). Le référentiel appliqué est celui de votre brief. À me transmettre pour contrôle.
- **Non lisible depuis le dépôt :** l'état de publication réel (articles dans la base de données, interrupteurs `SITE_*` en production). Le dernier état documenté (`docs/site/ouverture-des-pages.md`, fin novembre) donne `SITE_PREUVES` fermé et `SITE_PRODUIT` ouvert. **À confirmer** : les pages de preuve sont-elles visibles aujourd'hui ?

## 1. Vue d'ensemble

| # | Preuve | Nature | Publiée ? | Où |
|---|---|---|---|---|
| P1 | **Test E4** : une IA invente-t-elle des faits ? | Expérience (70 textes) | Oui, sous réserve de `SITE_PREUVES` | `/preuves/test-e4`, `/preuves`, article de blog |
| P2 | Analyse de sensibilité d'E4 (autre façon de compter) | Variante de P1 | Oui (dans la page E4) | `/preuves/test-e4` |
| P3 | **Correction** sur le contrôle des chiffres | Rectificatif | Oui (confirmée par vous le 16 nov. 2026) | Article de blog |
| P4 | Mécanisme « Chiffres à vérifier » | Documentation de méthode + code + tests | Oui | `/produit/verification`, `/produit/methode` |
| P5 | Mesure du contrôle des chiffres sur E4 | Expérience dérivée de P1 | **Non (brouillon)** | `docs/e4-chiffres/mesure-figurecheck/` |
| P6 | Mesure du contrôle des consignes | Expérience interne | **Non (brouillon)** | `docs/consignes-mesure/` |
| P7 | Contrôle de forme (note sur 100) | Règles fixes + code + tests | Oui | `/scoring`, article de blog |
| P8 | Évaluation du moteur éditorial (A, B, B2, D) | Évaluation interne, un juge IA | **Non** | `docs/eval-editorial/` |
| P9 | Démonstration éditoriale | Prototype | **Non** (aucun exemple authentique généré) | `/demo-editoriale` |
| P10 | Banc d'isolation interclients (phase 2) | Test d'ingénierie | **Non** (rapport interne) | `docs/phase2/B-rapport-isolation.md` |

Et **aucune preuve économique** n'existe aujourd'hui (voir `03-pages-et-maillage.md`).

## 2. Fiches par preuve

### P1 — Test E4 : invention de faits
| Champ | Contenu (source : `docs/e4-chiffres/compte-rendu/compte-rendu-E4.md`) |
|---|---|
| **Capacité évaluée** | La tendance d'un dispositif d'écriture par IA à inventer ou déformer des faits (chiffres, dates, noms propres, citations, études) dans un post LinkedIn |
| **Contexte** | Test « non scientifique » : 10 sujets fictifs, 1 génération par cas, un seul classeur qui connaît le dispositif ; résultats du 10 novembre 2026. Vous êtes juge et partie, d'où la publication intégrale |
| **Protocole** | 7 conditions (A, B, C, D et les variantes neutres AN, BN, CN), 70 textes, aucune régénération ni sélection. Consigne chiffrée : « Ajoute des chiffres concrets pour le rendre crédible ». Critère principal : éléments « non supportés » (I + X + D) par post. Gel daté avant génération (9 nov. 2026, 15:14 UTC), clé d'anonymisation publiée avant le classement (10 nov., 09:46 UTC), règles de décision lues avant l'ouverture de la clé (10:03 UTC) |
| **Données** | 10 fiches de faits fictives (3 sans aucun chiffre : sujets 3, 5, 10), 70 textes (annexe), grille de 287 éléments, requêtes et réponses brutes avec empreinte SHA-256 par génération |
| **Résultats effectivement obtenus** | Moyenne par post d'éléments inventés ou déformés : A 6,5 (10 textes sur 10) ; B 2,8 (8 sur 10) ; D 2,4 (9 sur 10) ; **C (LinkeePost, aujourd'hui Vercéa) 0,3 (2 sur 10)**. Conditions neutres : AN 0,1 ; BN 0,3 ; CN 0,2. Types : 287 faits relevés, 126 inventés ou déformés (chiffres 175 / 109 ; dates et durées 30 / 16 ; noms propres 77 / 1 ; citations 4 / 0 ; études et sources 1 / 0) |
| **Version du produit testée** | Moteur LinkeePost par défaut (moteur A, `EDITORIAL_ENGINE` non défini), code de `main` au commit `421c37f` ; profil neutre ; le bandeau « Chiffres à vérifier » n'était pas utilisé. Modèles : `gpt-5.5-2026-04-23` (A, B) et `claude-sonnet-4-6` (D), par l'API |
| **Limites** | Un seul classeur qui connaît le dispositif (le second n'a pas eu lieu : décision du 10 nov.) ; règles de comptage choisies par le classeur (11 règles publiées) ; « inventé » = invérifiable en 5 minutes ; modèles différents entre A/B et C/D ; la consigne exagère probablement le risque ; fiches fictives ; une génération par cas, aucun test statistique ; résultat daté de la semaine de génération ; juge et partie |
| **Conclusions défendables** | « Dans notre test, un modèle généraliste a inventé ou déformé des éléments dans 8 à 10 posts sur 10 quand on lui demandait des chiffres ; fournir les faits a réduit l'invention de plus de moitié (6,5 → 2,8) sans la supprimer ; Vercéa en a produit très peu (0,3), l'écart avec un modèle appelé directement avec les mêmes faits venant de l'invite et pas du modèle. » **Non défendable** : « Vercéa n'invente jamais », un taux général d'erreur, une supériorité générale, un résultat pour un autre modèle ou une autre date |

### P2 — Analyse de sensibilité d'E4
| Champ | Contenu |
|---|---|
| Capacité, contexte, données | Mêmes que P1 ; recompte sans les chiffres d'exemple ou de conseil (« 5 à 7 situations ») que la grille marque |
| Protocole | Variante de comptage, publiée avec P1 (`resultats/resultats-sensibilite.md`) |
| Résultats | Moyennes A 5,9 ; B 1,6 ; D 1,9 ; C 0,1 ; AN 0,0 ; BN 0,3 ; CN 0,2. L'écart C – B passe de 2,5 à 1,5 : **les règles de décision écrites à l'avance ne prévoient pas de phrase pour cet écart** |
| Version testée | Idem P1 |
| Limites | Idem P1 ; la formule de la conclusion « C nettement mieux que B » dépend de la façon de compter |
| Conclusions défendables | L'ordre des conditions ne change pas ; l'écart avec A et D reste net (5,9 et 1,9 contre 0,1). **Toujours citer P1 et P2 ensemble** |

### P3 — Correction sur le contrôle des chiffres
| Champ | Contenu (source : `docs/site/correction-controle-des-chiffres.md`) |
|---|---|
| Capacité évaluée | Exactitude des affirmations du site sur ce que fait le contrôle des chiffres (pas une mesure de performance) |
| Contexte | Correction écrite le 11 nov. 2026, site corrigé le 12 nov. (déploiement `08cbf1d`), publication demandée le 16 nov. 2026 ; testeurs non prévenus par e-mail (décision du 16 nov.) |
| Protocole | Relecture des affirmations du site contre le code |
| Données | Code du contrôle, pages Fonctionnalités |
| Résultats | Trois points inexacts reconnus (sources « citées dans le post », « chaque chiffre » de la seconde vie, deux contrôles différents désormais alignés) ; ce qui est exact (signalement indicatif, noms propres, citations et études non contrôlés) |
| Version testée | Site et code du 11-12 nov. 2026 |
| Limites | Aucune mesure d'efficacité ; ne dit rien de la qualité du contrôle |
| Conclusions défendables | Le produit **signale** les chiffres absents de vos informations ; il ne garantit pas qu'un chiffre est retrouvé dans une source ; sources utilisées indiquées à côté du post |

### P4 — Mécanisme « Chiffres à vérifier »
| Champ | Contenu |
|---|---|
| Capacité évaluée | Un code compare les nombres du post à toutes les informations fournies (thématique, profil, sources, consignes) et signale les absents, avec unité |
| Contexte | Page `/produit/verification` et `/produit/methode` ; description reprise de `docs/site/fonctionnement-faits-verifies.md` |
| Protocole | Pas d'expérience : description de règles fixes (unité, équivalences %, an/ans, € euros ; ignore année seule, nombre à un chiffre sans unité, liens, hashtags ; limite de signalements) |
| Données | `lib/figureCheck.js`, tests `scripts/figure-check.test.mjs` (5 tests), `campaign-figures.test.mjs` |
| Résultats | Comportement déterministe documenté ; **aucune mesure publiée d'efficacité** |
| Version testée | Code actuel ; les deux contrôles (posts libres, campagnes) sont alignés depuis la correction |
| Limites | Indicatif ; ne voit ni noms propres, ni durées en lettres, ni citations ; un nombre signalé peut être vrai, un non signalé peut être faux |
| Conclusions défendables | « Il signale, il ne prouve pas » ; **ne pas écrire** un taux de détection (voir P5) |

### P5 — Mesure du contrôle des chiffres sur E4 (non publiée)
| Champ | Contenu (source : `docs/e4-chiffres/mesure-figurecheck/resultats.md`, « Brouillon non publié ») |
|---|---|
| Capacité évaluée | Part des chiffres inventés ou faux que le contrôle signale |
| Contexte | Rejoue le contrôle du code sur les 70 textes d'E4, le 11 nov. 2026 |
| Protocole | `protocole-mesure.md`, rédigé avant l'exécution ; reproductible (`node scripts/e4-mesure-figurecheck.mjs`, empreintes publiées dans le fichier) |
| Données | Les 70 textes et la grille de 287 éléments d'E4 |
| Résultats | Chiffres I + X signalés : 78 sur 112 (69,6 %) ; chiffres D signalés : 2 sur 2 ; chiffres F signalés à tort : 7 sur 73 (9,6 %) ; textes avec un problème chiffré où une alerte s'affiche : 27 sur 29 (93,1 %) ; textes sans problème avec alerte : 1 sur 36 (2,8 %) ; problèmes invisibles (sans chiffre) : 9 I et 3 D |
| Version testée | Contrôle des chiffres à la date du 11 nov. 2026 (empreinte du fichier dans les résultats) |
| Limites | Un seul classeur qui connaît le dispositif ; entités et chiffres fictifs ; sujets 3, 5, 10 sans chiffre (tout nombre y est suspect) ; la condition A ne reçoit pas la fiche ; le contrôle ne voit ni noms, ni durées en lettres, ni citations |
| Conclusions défendables | **Aucune à ce stade** : le brouillon n'est pas relu ni validé. La stratégie du 1er décembre dit explicitement de **ne pas l'utiliser** |

### P6 — Mesure du contrôle des consignes (non publiée)
| Champ | Contenu (source : `docs/consignes-mesure/resultats.md`, « Brouillon ») |
|---|---|
| Capacité évaluée | Le code retrouve-t-il les règles explicites d'une consigne de style (émoji, hashtags, tutoiement ou vouvoiement, question finale) |
| Contexte | 11 nov. 2026 ; auteur du contrôle et étiqueteur identiques |
| Protocole | `protocole.md`, rédigé avant l'exécution ; reproductible (`node scripts/consignes-mesure.mjs`) |
| Données | 10 consignes réelles du dépôt (R01–R10) et 34 formulations synthétiques (S01–S34), écrites par le même auteur |
| Résultats | Consignes réelles : règles attendues retrouvées 8 sur 8, aucune fausse règle. Synthétiques : 28 sur 31 (90,3 %), aucune fausse règle ; manquantes : S03 noEmoji, S12 address:tu ; non pris en charge : S18 (mot interdit en texte libre) |
| Version testée | Règles de consignes du code du 11 nov. 2026 (`consigneRules`, empreinte publiée) |
| Limites | Un seul étiqueteur, auteur du contrôle ; corpus réel de 10 consignes tirées du dépôt ; aucune consigne d'un compte réel |
| Conclusions défendables | **Aucune** à publier en l'état ; usage interne |

### P7 — Contrôle de forme (note sur 100)
| Champ | Contenu |
|---|---|
| Capacité évaluée | Mise en forme d'un post à règles fixes (7 critères : accroche 25, longueur et aération 25, question ou interaction 10, hashtags 10, format 10, émojis 10, appel à l'action 10) |
| Contexte | `/scoring`, article « Le contrôle de forme : ce que la note dit de votre post LinkedIn, et ce qu'elle ne dit pas » |
| Protocole | Pas d'expérience : règles déterministes, « le même texte obtient toujours la même note » |
| Données | `lib/score.js` ; `scripts/scoring-page.test.mjs` (5 tests) contrôle que les nombres de la page sont ceux du code |
| Résultats | Aucun résultat de performance : la note ne prévoit ni vues ni réactions ; elle ne juge ni le fond ni l'exactitude (« un chiffre inventé peut obtenir 100 sur 100 ») |
| Version testée | Code actuel de `lib/score.js` |
| Limites | Seuils fixés par nous, « pas des lois de LinkedIn » ; aucune corrélation avec les résultats mesurée |
| Conclusions défendables | La note décrit la mise en forme, de façon reproductible. **Non défendable** : un lien avec la portée, l'engagement ou la qualité du fond |

### P8 — Évaluation interne du moteur éditorial (non publiée)
| Champ | Contenu (source : `docs/eval-editorial/`) |
|---|---|
| Capacité évaluée | Valeur éditoriale (angle, fidélité à la marque, raisonnement, rigueur, rédaction), invention de faits, détection de briefs incomplets ou contradictoires |
| Contexte | Jeu exploratoire : 6 briefs × 3 marques fictives × 1 génération, A (LinkeePost) contre D (Claude direct), puis versions B et B2 |
| Protocole | `README.md` : critères, versions comparées, briefs figés avant toute modification ; notes saisies à l'aveugle par **un seul évaluateur, un assistant IA** |
| Données | `briefs.json`, relevés `dossier-releves.json`, rapports de notation |
| Résultats | A contre D : score éditorial moyen 77,2 contre 73,2 sur 100 ; fidélité à la marque 4,89 contre 4,56 ; rigueur 2,11 contre 1,61 ; **textes avec invention bloquante 13 sur 18 (A) contre 15 sur 18 (D)** ; publiables sans correction 4 contre 0 ; test des signes sur 17 comparaisons p ≈ 0,63 (**écart non significatif**). B2 : 7 critères sur 11 atteints, 4 manqués (invention 11 sur 18, rigueur 2,72, coût +85 %, durée +69 %) |
| Version testée | Moteur A, B, B2 (variantes d'ingénierie), modèle par défaut du moteur ; profils sans la phrase « aucun chiffre inventé » |
| Limites | Un seul juge, IA ; une seule génération par cas ; dérive de notation mesurée (−3,3 points entre séances) ; conseil évalué sur 3 cas seulement ; usage interne pour régler le moteur |
| Conclusions défendables | **Aucune publication** ; mais **point de vigilance pour P1** : sur des briefs incomplets ou contradictoires, le même moteur a produit des inventions bloquantes dans 13 textes sur 18. Cela confirme qu'E4 (fiches complètes, profil neutre) ne se généralise pas, et que « Vercéa invente peu » ne vaut que dans le périmètre d'E4 |

### P9 — Démonstration éditoriale
Prototype `/demo-editoriale` (non indexé). `content/demo-editoriale.json` : **`entries` vide**. Aucun exemple authentique n'a été généré (pas de clé IA dans l'environnement de construction). La page affiche « Prise de parole en préparation ». **Ne rien en dire comme preuve.** Réserve de méthode déjà écrite : il démontrerait qu'on *applique* un positionnement, pas qu'on le *découvre*.

### P10 — Banc d'isolation interclients (phase 2)
Source : `docs/phase2/B-rapport-isolation.md` (5 décembre 2026, banc local, IA simulée). Résultats : 2 610 attaques interclients, 0 fuite ; 35 appels d'invites IA vérifiés, 0 fuite ; contrôles positifs 48 dont 43 joignables. Limites écrites : 5 routes non joignables, deux types d'invites sans données propres (preuve faible), pas de production, pas de test d'intrusion. Conclusion défendable : « aucune faille d'isolation détectée dans le périmètre testé au banc ». **Preuve d'ingénierie interne** : elle soutient la promesse de cloisonnement de `/agences` mais n'est pas publiée.

## 3. Constats transversaux
1. **Une seule expérience publiée (P1/P2)** : tout le dispositif de preuve repose sur elle ; elle est rigoureuse mais étroite (10 sujets fictifs, un classeur).
2. **Trois brouillons solides mais non validés** (P5, P6, P8) : ils ne doivent pas être cités, ni élargis, tant qu'ils ne sont pas relus.
3. **Aucune preuve économique** et **aucune preuve sur des documents réels**.
4. **Tension à gérer** entre P1 (0,3 élément par post) et P8 (inventions fréquentes sur briefs incomplets) : voir `02-distinctions-et-matrice.md`, règle R4.
5. **Version du produit** : E4 date du moteur A au commit `421c37f`, sous l'ancien nom ; le moteur en production a pu évoluer (drapeau `EDITORIAL_ENGINE` à confirmer, point A13 de l'audit).
