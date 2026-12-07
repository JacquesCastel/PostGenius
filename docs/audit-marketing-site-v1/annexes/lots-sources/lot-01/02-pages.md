# Lot 01 — Propositions par page

Statut : **proposition à valider avant implémentation.** Le wording n'est pas figé : chaque zone décrit son **rôle, son contenu attendu et sa structure rédactionnelle**, pas la phrase finale. Les wireframes desktop et mobile sont dans `wireframes.html`. Socle commun (pôles, composants, liens, CTA) : `01-socle-commun.md`.

---

## 1. Accueil `/`

### 1.1 Hiérarchie actuelle des messages (`HomeV2`)
1. Triptyque « Vos sources, vos consignes, votre voix. » + « Ce qui s'en écarte nettement, on le signale. »
2. « Rédige vos posts LinkedIn à partir de vos documents… signale les chiffres absents… » (le produit est un rédacteur de posts avec contrôle)
3. Exemple fictif de brouillon avec « 37 % » signalé
4. Trois gestes (sources, voix, relecture)
5. Deux contrôles (chiffres, forme)
6. Preuves (test E4) et « ce que nous ne promettons pas »
7. Offres, FAQ, appel final

Lecture : premier écran = un outil qui **rédige des posts LinkedIn avec un contrôle de chiffres**. C'est exact, mais c'est une fonctionnalité, pas un métier ; le problème professionnel n'apparaît nulle part.

### 1.2 À conserver
Le triptyque (mémorable ; il devient la signature, plus le titre), l'exemple fictif (meilleure preuve visuelle du site), les trois gestes, les deux contrôles, le bloc preuves et « ce que nous ne promettons pas », les offres, la FAQ, l'appel final. **L'ancienne accueil (`LegacyHome`, éditable depuis l'administration) n'est pas touchée.**

### 1.3 Nouveau zoning
| Zone | Rôle | Contenu attendu |
|---|---|---|
| Z1 Hero | Dire le métier et la promesse en un écran | Étiquette de territoire ; une promesse centrée sur le problème (une communication éditoriale qui part de ce que l'entreprise sait, et qui se vérifie) ; le triptyque en signature ; CTA primaire + lien méthode ; à droite l'exemple fictif conservé |
| Z2 Problèmes | Partir de la situation du lecteur | 4 `ProblemeCarte` (connaissance dispersée, sujets sans fil conducteur, écriture qui dérive des faits, pilotage à plusieurs) |
| Z3 Les cinq pôles | Montrer la chaîne | `ChainePoles` : connaissance, intelligence éditoriale, conception, production, pilotage ; chaque pôle lié à `/produit` |
| Z4 En pratique sur LinkedIn | LinkedIn comme application concrète | Les trois gestes conservés, étiquetés « aujourd'hui, sur LinkedIn : profil et page entreprise » |
| Z5 Deux contrôles | Rigueur visible | Bloc conservé (chiffres / forme) avec `PreuveLien` |
| Z6 Preuves et limites | Confiance | Test E4 conservé + `LimitesBloc` |
| Z7 Pour qui | Orienter | Deux entrées : dirigeants, consultants, équipes de communication → essai ; agences → `/agences` |
| Z8 Offres | Passer au choix | Bandeau conservé (tarifs inchangés) |
| Z9 FAQ | Lever les objections | 5 questions conservées + 2 : « Vercéa, c'est seulement pour LinkedIn ? » et « Remplace-t-il un conseil en stratégie de communication ? » (réponse honnête : non, il part de votre positionnement et le met en œuvre) |
| Z10 Appel final | Conclure | `BandeCTA` conservée |

### 1.4 Composants, liens, CTA
Nouveaux : `ProblemeCarte`, `ChainePoles`, `LimitesBloc`, `BandeCTA` ; existants : `Shell`, cartes, `details`. Liens : Z3 → `/produit` ; Z4 → `/produit/methode` ; Z5 → `/produit/verification`, `/scoring` ; Z6 → `/preuves/test-e4`. CTA : voir socle, section 6.

### 1.5 Structure rédactionnelle
Hero : *quel métier → quelle promesse → comment c'est vérifiable*. Chaque `ProblemeCarte` : *situation en une phrase → pôle*. Chaque pôle (Z3) : *verbe d'action + objet*. FAQ : *question de l'objecteur, réponse bornée*.

### 1.6 Points à arbitrer
- **A1.** Quelle accueil est en ligne en production (`SITE_ACCUEIL`) ? Je ne peux pas le lire ; la proposition s'applique à `HomeV2`. Si c'est l'ancienne qui est servie, elle est éditable depuis l'administration et le repositionnement doit y être saisi (ou `SITE_ACCUEIL=1` posé).
- **A2.** La métadonnée `title` actuelle (« Vos sources, vos consignes, votre voix ») est conservée ; la `description` garde « posts LinkedIn » pour le référencement.

---

## 2. Produit `/produit`

### 2.1 Hiérarchie actuelle
Titre « De vos sources à un post relu, étape par étape » → 4 étapes (sources, rédaction, contrôles, publication) → 6 blocs (matière, voix, publier, mesurer, équipe et clients, assistants IA) → 2 contrôles → sécurité → méthode.

Lecture : très bien documentée et honnête, mais **organisée autour du post**, pas autour du métier ; les fonctions viennent avant les problèmes.

### 2.2 À conserver
Tout le contenu des 6 blocs (aucun point supprimé : chaque puce est replacée dans un pôle), les pastilles d'offre, les deux contrôles, le bloc sécurité, le lien méthode, `SousNavProduit`.

### 2.3 Nouveau zoning
| Zone | Rôle | Contenu attendu |
|---|---|---|
| Z1 Hero | Promesse + chaîne | Problème → promesse ; `ChainePoles` ancrée sur les sections |
| Z2 Connaissance | `PoleSection` | Ancien bloc « Votre matière » ; dictée, partage mobile, seconde vie |
| Z3 Intelligence éditoriale | `PoleSection` | Copilote (ex-puce du bloc « Votre voix »), recommandations argumentées ; **limites explicites** (n'établit pas votre stratégie) ; pastille « selon ouverture » si le drapeau l'impose |
| Z4 Conception | `PoleSection` | Campagnes guidées, plan éditable, validation d'un plan (ex-bloc « Publier ») |
| Z5 Production | `PoleSection` | Ancien « Votre voix » + les deux contrôles intégrés (chiffres, forme) |
| Z6 Pilotage | `PoleSection` | Calendrier, validation, publication ; ancien « Mesurer » ; ancien « Équipe et clients » ; lien vers `/agences` |
| Z7 Autres usages | Contenu conservé | Assistants IA (Pro et Agence) |
| Z8 Sécurité et méthode | Confiance | Blocs sécurité et méthode conservés |
| Z9 Appel final | Conclure | `BandeCTA` |

### 2.4 Composants, liens, CTA
`PoleSection` (nouveau), `ChainePoles`, `PreuveLien`, `LimitesBloc`, `Pastille` (existant). Liens : chaque `PoleSection` → méthode, vérification ou scoring, preuve selon le pôle ; Z6 → `/agences` si ouvert. CTA : voir socle.

### 2.5 Structure rédactionnelle
Chaque pôle : **1) problème (une phrase) · 2) ce que fait Vercéa (3 à 4 puces, celles d'aujourd'hui) · 3) ce qui est vérifié (lien) · 4) limites (une phrase, honnête)**.

### 2.6 Points à arbitrer
- **A3.** Pôle « Intelligence éditoriale » : conserver le nom (votre brief) ou l'appeler « Recommandations » tant que F2 relève un écart fort sur les étapes 1 à 5. Ma recommandation : garder le nom **si et seulement si** la section affiche ses limites (Z3).
- **A4.** Le copilote et les conseils de performance sont derrière des drapeaux serveur : il faut confirmer ce qui est actif en production avant d'afficher ces lignes sans pastille.

---

## 3. Agences `/agences`

### 3.1 Hiérarchie actuelle
« Les posts LinkedIn de vos clients, sans y passer vos soirées » → 4 blocs (espace client, validation client, équipe, résultats) → offre (129 € HT par mois, 25 clients, 5 utilisateurs, quotas par client) → contact → méthode.

Lecture : centrée sur le gain de temps et les fonctions ; les **enjeux d'agence** (capitaliser, relier conseil et production, collaborer, être rentable) ne sont pas nommés.

### 3.2 À conserver
Les 4 blocs et leurs puces, tout le bloc d'offre (prix, quotas, annuel, au-delà de 25 clients), le bloc méthode, les deux CTA (ordre inversé).

### 3.3 Nouveau zoning
| Zone | Rôle | Contenu attendu |
|---|---|---|
| Z1 Hero | Parler à l'agence | Problème d'agence → promesse ; CTA primaire « Voir l'outil avec vos cas » |
| Z2 Les quatre enjeux | Nommer ce que vit l'agence | 4 `EnjeuAgence`, détaillés ci-dessous |
| Z3 Le parcours | Du brief à la publication | `ChainePoles` adaptée : brief client → plan validé → production → validation client → rapport |
| Z4 Les quatre blocs actuels | Preuve fonctionnelle | Conservés (espace par client, validation par lien privé, équipe, rapport mensuel), rattachés chacun à un enjeu |
| Z5 Limites | Honnêteté | `LimitesBloc` : Vercéa ne construit pas la stratégie de votre client |
| Z6 Offre | Passer au choix | Bloc d'offre inchangé |
| Z7 Appel final | Conclure | `BandeCTA` |

### 3.4 Les quatre enjeux, reliés aux capacités vérifiées
| Enjeu | Ce que Vercéa fait (vérifié) | Limite à écrire |
|---|---|---|
| **Capitaliser la connaissance client** | Chaque client est un compte à part : profil de rédaction, base de connaissances (100 sources par client), posts, résultats ; cloisonnement entre clients | La cohérence *entre* clients n'est pas gérée par le produit (F2, scénario S2) |
| **Relier conseil et production** | Brief importé (PDF, Word), plan de campagne éditable et validé par le client, production par lots, rédaction à la voix du client | Il prolonge votre conseil en production ; il ne construit pas la stratégie du client |
| **Collaborer** | Jusqu'à 5 utilisateurs, affectation des clients, cloisonnement, validation par lien privé sans compte, relances, récapitulatif quotidien | — |
| **Rentabilité** | Un prix pour l'agence (pas par client) ; posts illimités ; quotas par client | **Aucun gain de temps chiffré** : nous n'avons pas de mesure. Les données du pilote (`docs/phase2/H-matrice-pilote-et-go-no-go.md`) pourront en fournir plus tard |

### 3.5 Composants, liens, CTA
`EnjeuAgence`, `ChainePoles`, `LimitesBloc`, `BandeCTA`. Liens : `/produit/methode`, `/tarifs`, `/contact`, `/securite` (cloisonnement). CTA : primaire `/contact` (« Voir l'outil avec vos cas »), secondaire essai gratuit.

### 3.6 Structure rédactionnelle
Hero : *enjeu → promesse de continuité*. Chaque `EnjeuAgence` : *l'enjeu en une phrase · ce que fait Vercéa · la limite*. Pas de promesse de gain de temps ni de marge.

### 3.7 Points à arbitrer
- **A5.** Dire « moins de 5,2 € HT par client et par mois à 25 clients » (129 ÷ 25) est une arithmétique exacte sur les prix actuels, mais c'est un message de prix : **à valider avant usage** (vous avez interdit tout changement de tarification ; cela n'en est pas un, mais c'est un cadrage). Par défaut, je ne le mets pas.
- **A6.** Un témoignage d'agence ou un cas réel n'existe pas : la page ne peut pas en afficher. Zone prévue seulement quand un accord écrit existera.

---

## 4. À propos `/a-propos`

### 4.1 Hiérarchie actuelle
« Un outil qui préfère montrer ses limites » → pourquoi (le constat E4) → quatre règles → portrait (si renseigné) → FAQ → éditeur.

Lecture : une page de **confiance** réussie ; son récit est celui d'un outil de posts, pas d'un métier.

### 4.2 À conserver
Intégralement : titre fort, constat E4 (c'est l'origine réelle du produit), les quatre règles, le portrait conditionnel, la FAQ (4 questions), le bloc éditeur et mentions légales.

### 4.3 Nouveau zoning
| Zone | Rôle | Contenu attendu |
|---|---|---|
| Z1 Hero | Garder la promesse de rigueur | Titre conservé ; chapeau recentré : une exigence de vérifiabilité pour toute la communication éditoriale |
| Z2 Pourquoi | Origine | Constat E4 conservé ; une phrase de plus qui élargit : de la vérification des chiffres à une chaîne complète |
| Z3 Notre métier **(nouveau)** | Dire le territoire | Courte présentation de la communication éditoriale comme discipline, des cinq pôles, et de LinkedIn comme premier terrain |
| Z4 Quatre règles | Conservé | Inchangé |
| Z5 Portrait | Conservé | Inchangé |
| Z6 FAQ | Conservé + 1 | + « Pour qui est conçu Vercéa ? » |
| Z7 Éditeur et contact | Conservé | Inchangé |

### 4.4 Composants, liens, CTA
`LimitesBloc` (les quatre règles existent déjà), `ChainePoles` en version réduite. Liens : `/produit`, `/preuves`, `/produit/methode`. CTA : « Nous écrire » (conservé), secondaire « Voir la preuve ».

### 4.5 Structure rédactionnelle
*Le constat → ce que nous en avons fait → le territoire → ce que nous nous interdisons.*

---

## 5. Article de présentation (« C'est quoi Vercéa ? L'outil qui pilote votre présence LinkedIn »)

**Contrainte d'adresse.** L'article existe sous `/blog/c-est-quoi-vercea-l-outil-qui-pilote-votre-presence-linkedin` (l'ancienne adresse LinkeePost est déjà redirigée). **Je conserve cette adresse** : seuls le titre et le corps changent, donc aucune redirection nouvelle. Si vous voulez aussi changer l'adresse, j'ajouterai une entrée dans `lib/blogRedirections.js`, avec test.

**Limite.** Le texte vit dans la base (administration). Je ne l'ai pas lu : donnez-moi le texte actuel ou un export avant la réécriture.

### Structure proposée
1. Le problème professionnel (la connaissance de l'entreprise ne devient pas contenu éditorial)
2. Ce qu'est Vercéa : un logiciel pour la communication éditoriale (une phrase de définition)
3. Les cinq pôles en un court paragraphe chacun (problème → ce que fait Vercéa)
4. Un cas concret sur LinkedIn (reprise de l'exemple fictif de l'accueil)
5. Ce que Vercéa ne fait pas (limites)
6. Comment c'est vérifiable (méthode, vérification, test E4)
7. Pour qui (indépendants et dirigeants ; agences)
8. Appel à l'action (essai, méthode)

Titre : à choisir avec vous (trois pistes : *Vercéa, le logiciel de la communication éditoriale* ; *Ce que Vercéa fait de ce que votre entreprise sait* ; *Du savoir de l'entreprise au post vérifié*). Le mot LinkedIn reste dans le chapeau et la description, pour le référencement.

---

## 6. Critères d'acceptation : où ils sont tenus

| Critère | Comment |
|---|---|
| Proposition de valeur compréhensible dès le premier écran | Z1 de l'accueil : métier + promesse ; test de cinq secondes (socle, section 8) |
| Cohérence avec les capacités vérifiées | Tableau des pôles (socle, section 2) : chaque ligne a une limite écrite |
| Aucune perte de contenu utile ni d'URL | Chaque bloc actuel est replacé (tableaux « à conserver ») ; aucune adresse changée |
| Charte conservée | Composants et couleurs existants ; wireframes en gris neutre |
| Aucune modification de tarification | Blocs d'offre inchangés ; A5 arbitré avant tout usage |
| Aucun déploiement | Rien n'est implémenté |

## 7. Avant d'implémenter : ce que j'attends de vous
1. Le **prompt directeur** (pour contrôle de cette proposition).
2. Vos arbitrages : A1 à A6 et le choix du titre de l'article.
3. Le **texte actuel de l'article** de présentation.
4. Ensuite seulement : implémentation par page, sur branches séparées, en préservant les tests existants (plusieurs lisent le code source des pages) ; aucun déploiement sans votre accord.
