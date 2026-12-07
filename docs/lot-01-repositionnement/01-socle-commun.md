# Lot 01 — Socle commun du repositionnement

Statut : **proposition, rien n'est implémenté, rien n'est déployé.** Aucun changement de tarification.

## 0. Sources, et ce qui manque

| Source utilisée | Usage |
|---|---|
| Pages actuelles : `components/home/HomeV2.js`, `lib/landing.js` (ancienne accueil), `app/produit/page.js`, `app/agences/page.js`, `app/a-propos/page.js`, `lib/siteNav.js` | Hiérarchie actuelle des messages, contenus à conserver |
| `docs/phase2/F-intelligence-editoriale/02-evaluation-des-capacites.md` | Ce que le produit couvre réellement de la démarche éditoriale |
| `docs/audit-commercialisation/` (02 maturité, 07 écarts site/produit) et `docs/site/strategie-communication-commercialisation.md` | Capacités vérifiées, limites, promesses interdites |

**Manque important : je n'ai pas retrouvé le « prompt directeur Vercéa » ni le texte des « conclusions validées de l'audit initial »** (ni dans le dépôt, ni dans Notion). J'ai donc appliqué les objectifs et les cinq pôles de votre brief, et pris comme audit de référence celui de `docs/audit-commercialisation/` et l'évaluation F2. **À faire avant toute implémentation : me transmettre le prompt directeur pour que je contrôle cette proposition contre lui.**

Non lu : le texte actuel de l'article de présentation (il est dans la base, éditable depuis l'administration, pas dans le dépôt). Je propose donc sa structure, pas sa réécriture (voir `02-pages.md`, section 5).

## 1. Le constat qui cadre tout

L'évaluation F2 est claire : Vercéa est **fort sur la production et le pilotage** (rédaction fidèle à une identité écrite, sources avec chiffres vérifiés, campagnes validées par le client, planification, multi-clients) et **faible sur la stratégie en amont** (publics, objectifs commerciaux, hiérarchie des messages, pertinence stratégique d'un contenu). F2 écrit que positionner le produit comme « plateforme d'intelligence éditoriale » sur l'état actuel *survend* les étapes de diagnostic à plateforme de messages.

Conséquence pour ce lot : le territoire « logiciel métier de la communication éditoriale » est tenable, **à condition que le pôle « Intelligence éditoriale » ne promette que ce qui existe** (propositions de sujets argumentées, piliers, apprentissage sur vos choix) et jamais « construire votre stratégie ».

## 2. Architecture de valeur : cinq pôles reliés aux capacités vérifiées

| Pôle | Problème professionnel posé en premier | Ce que Vercéa fait (vérifié) | Maturité | Ce qu'on ne dit pas |
|---|---|---|---|---|
| **Connaissance** | « Ce que mon entreprise sait est dispersé : documents, notes, expertise orale. » | Base de connaissances (documents, liens, notes, dictée), faits dont chaque chiffre est contrôlé dans la source, « seconde vie » d'un contenu, mémoire par client en Agence | Opérationnelle | Que les faits extraits sont garantis exacts : le contrôle est indicatif |
| **Intelligence éditoriale** | « Je ne sais pas quoi dire, ni pourquoi maintenant. » | Recommandations de sujets argumentées (« pourquoi maintenant pour ce client »), piliers, équilibrage, anti-répétition, copilote qui s'affine selon vos choix | **Partielle** ; copilote et conseils derrière des drapeaux serveur | Qu'il définit vos publics, vos objectifs ou votre positionnement (F2 : écart fort) ; qu'il prédit des résultats |
| **Conception** | « Mes campagnes manquent de cohérence d'un post à l'autre. » | Campagnes avec brief importé (PDF, Word), plan éditable avant rédaction, plan validé par le client, production par lots | Partielle (mécanique solide, couverture de test à compléter) | Une hiérarchie de messages ; une plateforme de marque |
| **Production** | « Écrire prend du temps et dérive des faits. » | Rédaction à votre voix, 9 langues, retouche, variantes, contrôle des chiffres, contrôle de forme à règles fixes, contrôle des consignes explicites, visuels, kit vidéo | Opérationnelle | Des vues, de la portée ; que le contrôle des chiffres prouve qu'un chiffre est juste |
| **Pilotage** | « Piloter, faire valider et mesurer à plusieurs est lourd. » | Calendrier, programmation, validation avant envoi, publication, statistiques, coach (avec niveau de confiance), rapports, équipe et clients | Opérationnelle (sous réserve des vérifications en production) | Qu'il devine l'algorithme de LinkedIn ; que l'apprentissage sur résultats est complet (F2 : partiel, faible) |

Règle de rédaction : **chaque pôle s'ouvre par le problème, puis la capacité, puis la limite, puis le lien vers la preuve.** Les fonctionnalités techniques ne passent qu'après.

## 3. LinkedIn : une application concrète, pas le territoire

- Le territoire de marque devient : *logiciel de la communication éditoriale* (la discipline), avec la chaîne connaissance → pilotage.
- LinkedIn reste le **premier terrain d'application** : « Aujourd'hui, sur LinkedIn : profil et page entreprise ». Il garde sa place dans les métadonnées, la FAQ et les exemples (référencement et exactitude).
- Instagram et Facebook (livrés en #490, soumis à la revue Meta) **ne sont pas mentionnés** tant que l'approbation n'est pas obtenue. Aucune mention de TikTok (non implémenté).
- Les trois fonctions LinkedIn désactivées (scoring de prospects, suggestion de réponses, engagement sur posts de tiers) ne sont mises en avant nulle part.

## 4. Composants réutilisables

Existants à réutiliser tels quels (charte inchangée) : `Shell`, `SousNavProduit`, étiquette `KICK`, titre `H2`, carte blanche à bord `#EFE4E0` et rayon 28 px, pastille d'offre `Pastille`, question dépliable `details`, bande d'appel final rose `#F6E3E0`.

À créer (présentation uniquement, aucune donnée nouvelle) :

| Composant | Rôle | Pages |
|---|---|---|
| `ProblemeCarte` | Une situation professionnelle en une phrase + le pôle qui y répond | Accueil, Produit, Agences |
| `ChainePoles` | Les cinq pôles en chaîne (horizontale en bureau, verticale en mobile), chacun lié à sa section | Accueil, Produit, article |
| `PoleSection` | Pôle détaillé : problème / ce que fait Vercéa / ce qui est vérifié / limites / preuve | Produit |
| `PreuveLien` | Lien contextuel « méthode », « vérification » ou « preuve » avec libellé fixe | Toutes |
| `LimitesBloc` | « Ce que nous ne promettons pas » (existe déjà dans l'accueil, à extraire) | Accueil, Produit, Agences, À propos |
| `EnjeuAgence` | Enjeu d'agence + ce que Vercéa fait + limite | Agences |
| `BandeCTA` | Bande d'appel (titre, sous-titre, CTA primaire et secondaire) | Toutes |

Règle existante conservée : **un lien vers une page fermée par un interrupteur n'est jamais affiché** (`produitOuvert()`, `preuvesOuvertes()`, `agencesOuvert()`).

## 5. Liens vers la méthode, la vérification et les preuves

| Affirmation | Page de preuve |
|---|---|
| Qui fait quoi (IA, règles fixes, vous) | `/produit/methode` |
| Chiffres absents de vos informations signalés | `/produit/verification` |
| Contrôle de forme à règles fixes | `/scoring` |
| L'IA invente-t-elle des faits ? Mesure et limites | `/preuves/test-e4` (via `/preuves`) |
| Où sont les données, ce qui n'existe pas (SOC 2, ISO 27001) | `/securite` |
| Tarifs | `/tarifs` |

Chaque pôle a au moins un lien de ce tableau ; aucune affirmation chiffrée sans lien.

## 6. Parcours commercial et CTA

Étapes : **comprendre → vérifier → essayer → choisir**. Un seul CTA primaire par écran ; les libellés restent liés à `ACCESS_MODE` (`pick`) comme aujourd'hui.

| Page | CTA primaire | CTA secondaire | Étape |
|---|---|---|---|
| Accueil | Essayer sur vos propres sources (`/app`, ou « Demander une invitation » en bêta) | Voir comment ça marche (`/produit/methode`) ; Voir la preuve (`/preuves`) | comprendre, essayer |
| Produit | Essayer sur vos propres sources | Comparer les offres (`/tarifs`) ; Comment l'outil fonctionne | vérifier, choisir |
| Agences | **Voir l'outil avec vos cas** (`/contact`) | Démarrer l'essai gratuit | choisir (cycle plus consultatif) |
| À propos | Nous écrire (`/contact`) | Voir la preuve | confiance |
| Article | Essayer sur vos propres sources | Lire la méthode | comprendre |

Pour les agences, j'inverse l'ordre par rapport à la page actuelle : un acheteur d'agence veut d'abord voir l'outil sur ses propres cas.

## 7. Contraintes tenues

- **URLs** : aucune page supprimée ni renommée. Les interrupteurs `SITE_*` et l'ancienne accueil (`LegacyHome`, strictement inchangée tant que `SITE_ACCUEIL=1` n'est pas posé) restent. L'article garde son adresse.
- **Charte** : couleurs, polices, rayons, composants existants.
- **Tarification** : ni prix, ni quotas, ni contenu des plans modifiés.
- **Capacités** : chaque affirmation renvoie à une ligne du tableau de la section 2.

## 8. Test du premier écran (critère d'acceptation 1)

Avant validation finale : test de cinq secondes sur cinq personnes hors projet (dirigeant de PME, consultant, responsable de communication, deux personnes d'agence). Trois questions : à quoi sert ce produit ? pour qui ? que fait-il de plus qu'un outil qui écrit des posts ? Critère de réussite proposé : au moins 4 sur 5 formulent une réponse compatible avec la proposition. Je n'ai pas de données : c'est un protocole à exécuter, pas un résultat.
