# D — Plan du correctif P0 : promesses obsolètes et inexactes

**Statut : plan seul, soumis à votre validation. Aucun fichier de l'application modifié, aucun mécanisme métier touché, rien n'est déployé.** Les numéros de ligne sont ceux de `main` à `50b613d` (branche de travail incluse).

## 0. Ce que le contrôle a ajouté à l'audit du Lot 05
En relisant tous les points d'émission de texte public (pas seulement les pages), j'ai trouvé **quatre emplacements que le Lot 05 n'avait pas listés** : l'assistant public du site (prompt système), l'ancienne accueil (`LegacyHome`), les offres par défaut de `lib/landing.js`, l'animation `BrandMotion`. Ils portent les mêmes promesses. Détail en §2 (lignes N30 à N36 du registre, document C).

## 1. Faits qui cadrent le correctif [F]
- Trois fonctions sont bloquées côté serveur par `lib/compliance.js` (middleware) tant que `lib/complianceRegistry.js` est vide : `lead_scoring` (notation et approche, **et** capture automatique des commentateurs), `comment_reply_ai` (suggestions de réponses), `auto_engagement` (commentaires et réactions sur posts de tiers). Registre vide au 2026-12-05.
- **L'application elle-même affiche encore ces écrans** (`app/app/page.js` : écran « Interagir », vue Leads, étape « Leads » de l'inscription) et renverra une erreur 403 `feature_disabled` à l'utilisateur. Ce n'est pas du ressort de ce correctif (aucun mécanisme métier ni écran applicatif modifié) : **écart transmis au chantier produit** (voir §6).
- `lib/planFeatures.js` (`COMPARE`) est importé par **trois consommateurs** : `/tarifs`, **et deux endroits de l'application** (`app/app/page.js` lignes 9667 et 9842, tableau comparatif des offres et indication « disponible à partir de »). Toute modification se voit donc aussi dans l'application.
- Textes **éditables en base** (table `SiteContent`) : `landing` (accueil historique, hero, offres, FAQ) et `page-cgu`, `page-confidentialite`, `page-mentions-legales`, `page-securite`. Si la base contient une version éditée, **le code par défaut n'est pas ce qui s'affiche** : ces textes se corrigent par l'administration, après export (procédure du document I §4).
- Publication : (a) un post **programmé** part au créneau choisi, avec validation avant envoi optionnelle ; (b) la **publication autonome du copilote** (`User.autoPublishThreshold`, `lib/editorial/autopilot.js`) est opt-in, désactivée par défaut, et **retirée automatiquement aux comptes clients d'agence** (ligne 38 de `autopilot.js`).

## 2. Liste exacte des formulations concernées, et propositions
Légende : **S** suppression · **R** reformulation · **C** à conditionner (afficher seulement si `featureEnabled(...)`) · **J** validation juridique. « Remplacement » est une **proposition de texte**, pas un texte final.

### 2.1 Leads et notation (`lead_scoring`)
| ID | Fichier:ligne | Formulation actuelle | Proposition |
|---|---|---|---|
| P0-01 | `lib/planFeatures.js:17` | « Base de leads et matching avec votre cible, noté par l'IA (ajout à la main ; automatique depuis les commentaires de page) » (valeur : « Automatique et manuelle » / « Manuelle ») | **R** → « Base de contacts : ajout à la main, statut, notes, export CSV » (valeur : tous les plans). La notation IA et l'alimentation automatique sont retirées |
| P0-02 | `lib/planFeatures.js:28` | « Page entreprise : publication, alertes de commentaires, leads » | **R** → « Page entreprise : publication, alertes de commentaires, statistiques de page » |
| P0-03 | `app/fonctionnalites/page.js:15` (méta description) | « … base de leads, veille … » | **R** → retirer « base de leads » |
| P0-04 | `app/fonctionnalites/page.js:28` | pastille « Leads » du schéma | **S** |
| P0-05 | `app/fonctionnalites/page.js:506-537` | section « Leads et matching… Vos commentateurs deviennent des leads, comparés à votre client idéal » + 5 puces | **S** de la section ; si la base de contacts manuelle doit rester visible : une puce dans une autre section |
| P0-06 | `app/comment-ca-marche/page.js:91` | « …les auteurs rejoignent une base de leads, comparés par l'IA à la cible et au « bon lead »… » | **R** (voir P0-09) |
| P0-07 | `components/home/LegacyHome.js:38` | carte « Leads et matching » (« …l'IA compare chaque personne… et la note… ») | **S** de la carte (ou **R** en « Contacts ») |
| P0-08 | `app/api/chat/route.js:29-30, 43-44` | prompt de l'assistant public : « Page entreprise (… leads …) », « Leads et matching : … arrivent automatiquement dans une base de leads, notées par l'IA… », plans : « leads en ajout manuel », « leads automatiques » | **R** : mêmes retraits ; l'assistant ne doit plus affirmer ce que le serveur refuse |
| P0-08b | `components/BrandMotion.js:7, 269-270, 306-308, 494, 525` (utilisé par `LegacyHome` et `/motion`) | animation « funnel commentaires → Leads notés par l'IA », « Vos commentaires, comparés à votre cible » | **S** du segment « leads » de l'animation, ou **ne plus afficher** l'animation sur `LegacyHome` ; `/motion` est en noindex. **Attention : composant d'animation à 39 s, modification non triviale** → option « retirer l'animation de la page » |
| P0-08c | `lib/footer-pages.js:77` (confidentialité, section commentaires de page) et `:121` (sécurité) | décrit en détail la notation d'un lead, les données transmises à l'IA, « écran Leads » | **J** : le traitement n'a pas lieu tant que la fonction est désactivée ; la politique doit dire « fonction désactivée à ce jour ; en cas de réactivation, voici le traitement ». Texte à valider par le juriste (ne pas supprimer l'information de transparence) |

### 2.2 Engagement et suggestions de réponses (`auto_engagement`, `comment_reply_ai`)
| ID | Fichier:ligne | Formulation actuelle | Proposition |
|---|---|---|---|
| P0-09 | `app/comment-ca-marche/page.js:91` | « Commentez et répondez à votre réseau depuis l'écran Interagir, avec des suggestions écrites dans votre voix » | **S** de cette phrase ; garder « alertes quand quelqu'un commente la page » (lecture de vos propres commentaires, non bloquée) |
| P0-10 | `app/fonctionnalites/page.js:484-504` | section « Commentez et réagissez sans quitter Vercéa » : « commentez et réagissez à n'importe quel post LinkedIn », « réponse directement sous le commentaire… avec une suggestion dans votre voix », « Journal… » | **S** de la section, sauf la puce « alerte quand quelqu'un commente la page entreprise » et les compteurs de commentaires/réactions dans les statistiques (à déplacer dans « Mesure ») |
| P0-11 | `app/fonctionnalites/page.js:154` | « Partager vers Vercéa : commenter, écrire un post ou garder un lien dans la base » | **R** → retirer « commenter » |
| P0-12 | `lib/planFeatures.js:15` | « Interactions LinkedIn (commenter, réagir) » (vrai sur les 3 plans) | **S** |
| P0-13 | `lib/landing.js:45` | liste de l'offre Pro : « Interactions LinkedIn (commenter, réagir) » | **S** (valeur par défaut ; **si la base contient `landing`, c'est la version en base qui s'affiche**) |
| P0-14 | `app/api/chat/route.js:29` | « Partager vers Vercéa : … pour le commenter » | **R** |

### 2.3 Pilote automatique et « rien n'est publié sans votre action »
| ID | Fichier:ligne | Formulation actuelle | Constat | Proposition |
|---|---|---|---|---|
| P0-15 | `lib/footer-pages.js:105` (sécurité, « En bref ») | « Rien n'est publié sans une action de votre part, y compris quand vous utilisez un assistant IA connecté. » | Inexact en deux points : un post programmé part sans clic au créneau ; la publication autonome du copilote (opt-in) publie sans relecture | **R** → « Rien n'est publié que vous n'ayez programmé ou validé. Les assistants IA connectés ne créent que des brouillons. Une option, désactivée par défaut, permet au copilote de publier seul ; elle n'existe pas pour les comptes clients d'une agence. » |
| P0-16 | `lib/planFeatures.js:12` | « Programmation & pilote automatique » (3 plans) | Mélange deux choses | **R** → « Programmation aux créneaux choisis » ; ligne distincte « Publication autonome du copilote (option, désactivée par défaut) » si vous voulez la montrer |
| P0-17 | `app/fonctionnalites/page.js:540-545` | « les posts partent seuls aux bons créneaux, après votre validation si vous le souhaitez » ; « Publication automatique sur vos créneaux » | Juste pour la programmation ; le titre « pilote automatique » prête à confusion | **R** du titre : « Programmation » |
| P0-18 | `lib/landing.js:93` (FAQ ancienne accueil) | « Ou laissez le pilote automatique gérer de bout en bout. » | Promesse de publication de bout en bout, sans réserve | **R** → « Ou programmez et laissez les posts partir aux créneaux choisis. » |
| P0-19 | `app/produit/page.js:74` | « …rien ne part sans votre accord si vous le souhaitez » | Déjà conditionnel : **à conserver** | — |
| P0-20 | `app/produit/methode/page.js:109` | exception pilote automatique, désactivé par défaut | **Exact : modèle de formulation** | — |

### 2.4 Tarifs, quotas, abonnement, engagements légaux
| ID | Fichier:ligne | Formulation actuelle | Constat | Proposition |
|---|---|---|---|---|
| P0-21 | `lib/footer-pages.js:43` (CGU §6) | « tarifs… affichés sur la page d'accueil… L'abonnement est mensuel » | Les tarifs sont sur `/tarifs` ; une offre annuelle (9 mois payés) existe | **J** → « affichés sur la page Tarifs… abonnement mensuel ou annuel » ; **le texte sous-jacent doit être validé par un juriste** |
| P0-22 | `lib/footer-pages.js:47, 57, 163` | « [À COMPLÉTER : ville du siège / raison sociale / forme juridique…] » | Espaces réservés visibles s'ils ne sont pas remplacés en base | **J** : relire en ligne ; informations de Wharf SARL à saisir par vous dans l'administration (le code ne les invente pas) |
| P0-23 | `app/tarifs/page.js` (astérisque) et CGU §4 | « Illimité… usage individuel raisonnable » | Les plafonds techniques (10 requêtes/min, 100/jour par espace) ne sont pas cités | **R** (optionnel) → une phrase : « des limites techniques par minute et par jour protègent le service » |
| P0-24 | `lib/plans.js`, `lib/landing.js` (19/49/129), `app/api/chat/route.js:43-45` (19/49/129) | prix et quotas | **Cohérents entre eux** [F]. Prix annuels et prix Stripe : **non vérifiables ici** | Aucun changement ; contrôler dans Stripe que les 6 prix correspondent |
| P0-25 | `lib/planFeatures.js:20` | « Contrôle de forme & réécriture » : Essentiel « non » | Cohérent avec `plans.js` | Aucun changement |
| P0-26 | `lib/planFeatures.js:24` | « Accès par assistant IA… : lecture et brouillons, jamais de publication » | Exact | Conserver |

## 3. Ce qui ne change pas
Prix, quotas, noms d'offres ; `lib/compliance.js` et le registre ; les routes `/api/*` ; l'écran « Interagir » et les vues Leads de l'application ; les moteurs éditoriaux et les fichiers gelés ; l'ensemble des pages hors liste.

## 4. Dépendances avec l'application
| Dépendance | Effet | Mesure |
|---|---|---|
| `COMPARE` partagé (`/tarifs`, `app/app/page.js:9667` et `:9842`) | Le comparatif **dans l'application** change aussi ; `unlockedBy` renvoie la première offre incluant la ligne | Vérifier visuellement les deux écrans ; garder la même forme de données `{label, value}` |
| `lib/landing.js` = valeurs par défaut de `getLanding()` | Corriger le code ne change rien si `SiteContent[landing]` existe | Export (document I §4), puis correction par l'administration **après** autorisation |
| Textes `page-*` en base | idem | idem |
| `app/api/chat/route.js` | Le prompt est en code : modifiable ; l'assistant utilise un petit modèle | Relire 5 réponses types après correction (sans appel automatisé) |
| `BrandMotion` | Composant client complexe | Option la plus sûre : ne plus l'afficher sur `LegacyHome` |
| Sitemap | `/fonctionnalites` et `/comment-ca-marche` y figurent | Inchangé tant que la décision G.1 n'est pas prise |
| Écrans applicatifs Interagir/Leads | Affichent encore les fonctions bloquées (403) | **Hors périmètre** ; transmis au produit (§6) |

## 5. Plan de non-régression
1. **Avant** : suite complète `node --test scripts/*.test.mjs` (référence : 656 pass / 5 non exécutés / 0 échec) ; capture HTML de `/tarifs`, `/fonctionnalites`, `/comment-ca-marche`, accueil historique, `/securite` en local pour comparaison.
2. **Tests source-string existants** à relire : `scripts/accueil.test.mjs`, `navigation.test.mjs`, `redirections.test.mjs`, `institutionnel.test.mjs`, `nom-affiche.test.mjs` (ils lisent `lib/footer-pages.js`, `LegacyHome`, `landing.js`) ; chacun doit rester vert sans être assoupli.
3. **Nouveau test garde-fou** (`scripts/promesses-desactivees.test.mjs`) : pour chaque fonction de `RISK_FEATURES`, une liste de motifs interdits dans les sources publiques (`lib/planFeatures.js`, `lib/landing.js`, `app/fonctionnalites`, `app/comment-ca-marche`, `components/home/*`, `lib/footer-pages.js`, `app/api/chat/route.js`) tant que `COMPLIANCE_VALIDATIONS` est vide. Motifs initiaux : « leads? (notés?|et matching|automatique)», « noté par l'IA », « commenter, réagir », « n'importe quel post », « suggestions? (écrites|dans votre voix) » ; liste d'exceptions explicite et commentée.
4. **Test de cohérence tarifaire** : `PLANS` ↔ `landing.js` ↔ prompt de l'assistant (prix et quotas extraits et comparés).
5. **Test « sécurité »** : le texte « En bref » mentionne l'exception de publication autonome.
6. **Après** : suite complète ; rendu local des pages ; contrôle visuel de l'écran comparatif **dans l'application** ; vérification que `featureEnabled(...)` reste faux et que les routes répondent toujours 403 (`scripts/compliance-gate.test.mjs`).
7. **Hors code** (à votre main, après autorisation) : export des textes en base, comparaison, correction par l'administration, relevé public (`scripts/site-public-check.sh`).
8. **Critères d'acceptation** : aucun motif interdit dans les sources publiques ; 0 test rouge ; prix inchangés ; comparatif applicatif lisible ; aucun fichier hors liste modifié (`git diff --stat`) ; aucune route `/api` modifiée.

## 6. Écarts à transmettre (sans les corriger ici)
**Produit.** (1) Les écrans Interagir et Leads de l'application restent accessibles et mènent à une erreur 403 : masquer ou expliquer ; (2) l'étape « Leads » de l'inscription (`app/app/page.js` ~14182) demande une cible dont l'usage principal est bloqué ; (3) `lib/teamEmails.js` (« Répondre depuis Interagir », e-mails de nouveaux leads) peut encore envoyer des courriels qui renvoient vers ces fonctions. **Sécurité/juridique.** (4) Textes de confidentialité décrivant un traitement qui n'a pas lieu (P0-08c) ; (5) CGU §6 ; (6) transferts hors UE et DPA non signés.

## 7. Décisions à prendre avant toute intervention [D]
a. Supprimer (recommandé) ou conditionner par `featureEnabled` ? (conditionner nécessite que les pages lisent l'état serveur : plus de code.) b. `BrandMotion` : retirer de `LegacyHome` ? c. Maintenir la décision G.1 (corriger vs redirections) ? d. Autoriser l'export des contenus en base (document I) ? e. Un juriste pour P0-08c, P0-21, P0-22.
