# Inventaire de recette : contenus éditables en base

**Méthode.** La base de production n'est pas accessible depuis cette branche. L'inventaire repose sur (a) les valeurs par défaut du code (`lib/landing.js`, `lib/footer-pages.js`) et (b) l'instantané des contenus réels pris pour le chantier P0 (`docs/phase3-p0/contenus-avant/`, 22 fichiers : 18 articles et 4 pages légales/sécurité, mi-novembre 2026). Ce que contient aujourd'hui la base peut avoir changé depuis : **Jacques doit rapprocher cet inventaire de l'administration avant toute décision.** Aucun contenu n'a été modifié, aucun article supprimé.

**Principe.** La préservation du patrimoine SEO signifie conserver les URL, les redirections et les articles, pas les promesses devenues inexactes. Les corrections proposées portent sur le texte, jamais sur l'adresse.

## 1. Précédence : ce qui prend le pas sur les nouveaux textes

| Contenu en base | Où il s'affiche | Prend le pas sur le nouveau site ? |
|---|---|---|
| Landing (`SiteContent` clé `landing`) : héros, offres, FAQ | Ancienne page d'accueil uniquement | Non en V2 : l'accueil V2 a ses propres textes. Oui pour les **prix** (affichés par la page Tarifs) |
| Landing, offres : `desc`, `highlight`, `features` | Page Tarifs | `desc` et badge « Le plus choisi » sont **neutralisés en V2** (descripteurs V2, `masquerBadge`). Les `features` ne sont pas affichées par la page Tarifs V2 |
| Pages du pied de page (CGU, confidentialité, mentions légales, sécurité) | `/cgu`, `/confidentialite`, `/mentions-legales`, `/securite` | **Oui, sans filtre** : la base remplace les défauts. La V2 ne les réécrit pas |
| Articles de blog (18) | `/blog/...` | Oui, ils vivent hors du site refondu |
| Article de correction du contrôle des chiffres | `/blog/correction-...` | Le lien depuis Preuves n'apparaît que si l'article est publié (`lib/articleCorrection.js`) |

## 2. Landing : offres et FAQ

| Élément | Constat (défaut du code) | Action proposée |
|---|---|---|
| Offre Pro : ligne « Interactions LinkedIn (commenter, réagir) » | Fonction `auto_engagement` désactivée par défaut (`lib/compliance.js`) ; ligne présente dans `LANDING_DEFAULTS` et dans `COMPARE` (le comparatif V2 la filtre) | Retirer la ligne de la base si elle y figure |
| `highlight: true` sur Pro | Alimente le badge « Le plus choisi », sans statistique réelle | Passer à `false` en base (sans effet visible en V2) |
| `desc` des offres (« Pour publier régulièrement sans y passer ses soirées »…) | Remplacés en V2 ; utilisés par l'ancien site | Aucune action tant que l'ancien site vit |
| FAQ « Qui écrit réellement les posts ? » : « chaque post peut être retouché, validé ou refusé avant publication » | Vrai seulement avec validation active | Ajouter « avec la validation avant publication (offres Pro et Agence) » |
| FAQ « Mes posts seront-ils publiés sans mon accord ? » | Exacte : mentionne la publication autonome, désactivée par défaut | Aucune |
| FAQ résiliation, essai 14 jours, annuel | Cohérentes avec `TRIAL_DAYS`, la résiliation en fin de période et `ANNUAL_MONTHS` (9 mois payés) | Aucune |

## 3. Pages légales et Sécurité

Voir `SECURITE_MATRICE.md` (22 lignes). Écarts majeurs : fonctions LinkedIn désactivées décrites comme actives (réponses aux commentaires, notation de contacts), promesse absolue « Rien n'est publié sans une action de votre part », délai de suppression de 30 jours, occurrences de l'ancien nom « LinkeePost » et de « Vercea » sans accent.

## 4. Les 18 articles

| Article (slug tronqué) | Constat | Gravité | Action proposée |
|---|---|---|---|
| comment-transformer-les-commentaires-linkedin-en-leads… | Décrit la notation IA des commentateurs « Dans Vercéa… », la suppression à 24 h/48 h, la base de leads alimentée par les commentaires de la page (fonction `lead_scoring` désactivée) | **Élevée** | Reformuler les passages « Dans Vercéa » : la méthode reste valable, la fonction est suspendue ; ne pas supprimer l'article |
| page-entreprise-ou-profil-personnel-linkedin-lequel-animer… | « alertes de commentaires, et base de leads alimentée automatiquement » | Élevée | Remplacer par « publication sur le profil et sur la page entreprise » |
| linkedin-pour-dirigeant-de-pme-une-routine-de-30-minutes… | « il rédige… vous validez, il programme et publie. Les commentaires de votre page alimentent une base de leads notés » ; « Rien n'est envoyé à votre place sans votre accord » | Élevée | Retirer la phrase sur les leads ; nuancer « vous validez » (validation avant publication selon l'offre) |
| c-est-quoi-vercea-l-outil-qui-pilote-votre-presence-linkedin | Positionnement « pilote votre présence LinkedIn » ; « les posts partent automatiquement… activez la validation » (exacte) | Moyenne | Mettre à jour le titre et l'introduction vers « communication éditoriale » en gardant l'URL |
| nouveau-pilotez-vercea-depuis-claude-chatgpt-codex-ou-cursor | Décrit l'accès par assistant (Pro et Agence) ; « l'accès tombe automatiquement » si un client est retiré | Faible | Vérifier la mention « brouillons uniquement » |
| correction-ce-que-fait-reellement-le-controle-des-chiffres-de-vercea | Pertinent pour la rubrique Corrections ; contient « les chiffres qui ne figurent pas… sont signalés » | Faible | Aligner sur la formule de référence V2.1 (comparaison et signalement des écarts, sans détection exhaustive) |
| la-note-du-post-vercea | Critère « Format » : à relire (10 points texte, 8 pour une vidéo) | Moyenne | Aligner sur la page Scoring V2.1 |
| taux-d-engagement-linkedin-benchmarks-2026-… ; quand-publier-sur-linkedin-… ; carrousel-video-texte-… ; accroche-post-linkedin ; publier-video-linkedin ; panne-d-idees-… ; ecrire-ses-posts-linkedin-a-la-voix-… ; posts-linkedin-partir-de-ce-que-vous-savez ; publier-sur-linkedin-sans-rien-inventer-… ; nouveautes-vercea-video-youtube ; une-ia-qui-ecrit-votre-post-linkedin-invente-t-elle-des-faits-… | Contenus de territoire SEO LinkedIn, sans promesse sur les fonctions désactivées d'après la recherche par mots-clés | Faible | Relecture éditoriale uniquement ; l'article E4 reste historique (voir la note datée) |

Territoire SEO : LinkedIn reste un territoire à préserver (titres, URL, maillage) ; la V2 ne le supprime pas.

## 5. Essai gratuit, abonnement annuel, résiliation (vérifié dans le code)

- Essai : 14 jours, sans carte bancaire (`TRIAL_DAYS = 14`, texte de la page Tarifs).
- Annuel : 9 mois payés sur 12, « 3 mois offerts » (`ANNUAL_MONTHS`, `ANNUAL_OFFER`).
- Changement d'offre : montée immédiate avec prorata, descente en fin de période (`lib/plans.js`).
- Résiliation : fin de la période payée ; la suppression du compte résilie immédiatement (`app/api/account/route.js`).
