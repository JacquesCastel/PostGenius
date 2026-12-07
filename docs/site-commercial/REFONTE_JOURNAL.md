# Refonte du site commercial : journal des lots

Branche de référence : `feature/vercea-commercial-website-v2` (créée depuis `main` au commit `0de588b`, après les PR #496 à #501). Aucun développement sur `main`, aucune fusion intermédiaire, aucun déploiement. Prévisualisation : `PREVISUALISATION.md`.

## Interrupteurs (tous absents en production)

| Variable | Effet |
|---|---|
| `SITE_PREVIEW=1` | instance de prévisualisation : tout le nouveau site s'ouvre, le site se déclare non indexable (robots.txt, balise robots, plan du site vide) |
| `SITE_V2=1` | mise en production du nouveau site, d'un geste, sur autorisation explicite uniquement |
| `SITE_CONSULTANTS`, `SITE_DEMOS`, `SITE_ENTREPRISES` | ouverture page par page des nouvelles pages (comme `SITE_PRODUIT`, `SITE_PREUVES`, `SITE_AGENCES` pour les existantes) |

Sans aucun de ces interrupteurs, le rendu public est celui d'avant la refonte (vérifié : nouvelles pages et pages fermées en 404, navigation d'avant, robots.txt d'avant). Le repli des composants clients (écran de connexion) n'est pas modifié.

## S0 — Socle (fait)
- `lib/sitePreview.js`, `lib/siteNouvellesPages.js` ; `lib/siteNav.js` : navigation « Produit · Pour qui · Démonstrations · Preuves · Tarifs · Blog · Contact » (Pour qui : Expert, Agence, Entreprise, seulement les pages ouvertes), pied de page et plan du site.
- `components/SiteHeader.js` : sous-menu « Pour qui » (bureau et téléphone).
- Pages `/consultants-experts`, `/demonstrations`, `/entreprises` : 404 par défaut, gabarit provisoire en prévisualisation (contenus des lots S2, S6, S7).
- Prévisualisation isolée : `docker-compose.preview.yml`, `Caddyfile.preview.exemple`, `PREVISUALISATION.md`.
- URL existantes, redirections, canonical, articles : non modifiés (aucune route supprimée ni redirigée).

## S1 — Accueil (première version)
- `components/home/HomeV3.js` et `components/site/CapitalIllustration.js` (illustration : matière première → capital éditorial → angle, campagne, prise de parole). Ancienne accueil conservée, servie sans interrupteur.
- Progression : promesse, constat, capital éditorial et cadre de marque, trois univers (Expert, Agence, Entreprise en programme pilote), fonctionnement en quatre temps, singularité et contrôles (exemple « 37 % » conservé ici, fictif et signalé), méthode et preuves (test E4 et ses limites, « ce que nous ne promettons pas »), conversion « Et si nous commencions par ce que vous savez ? ».
- Captures : `captures/accueil-desktop.jpg` (1440 px), `captures/accueil-mobile.jpg` (390 px), prises en prévisualisation locale sans base ; sans données réelles.

## S2 — Expert (première version)
- `app/consultants-experts/page.js` : accroche « Votre expertise mérite d'être entendue. », cinq axes argumentaires, démonstration préparée (source → connaissance mobilisée → identité éditoriale → angle proposé avec sa raison → brouillon et contrôle), offres Essentiel et Pro lues dans `lib/plans.js`, conversion « Et si nous commencions par ce que vous savez ? », CTA « Valoriser mon expertise ».
- La démonstration est signalée « scénario préparé, données entièrement fictives, pas un résultat de test » ; elle n'emploie que des capacités disponibles (recommandation avec angle et justification, signalement des chiffres absents).
- Captures : `captures/expert-desktop.jpg`, `captures/expert-mobile.jpg`.

## S3 — Agences (première version)
- `components/site/AgencesV3.js`, servi par `/agences` seulement avec SITE_V2 ou SITE_PREVIEW ; la page d'avant reste servie sinon (même interrupteur `SITE_AGENCES`, inchangé).
- Ordre : hero, constat « D'une mission à l'autre, ne repartez pas de zéro. », quatre dimensions (Capitalisez, Concevez, Produisez, Pilotez), organisation multiclient, fiabilité (existant et limites), offre (valeurs lues dans `lib/plans.js` et `lib/agency.js`), conversion « Et si nous partions de votre manière de travailler ? », CTA principal « Demander une démonstration personnalisée » (vers `/contact`).
- Le wireframe « 2 bis. Agences » (branche `claude/arbitrages-v1-1796644157`) est repris : problème d'abord, puis capitalisation, singularité, continuité, organisation, validation, pilotage, preuves, offre, limites. Les liens vers `/demonstrations#agence` et les preuves n'apparaissent que si ces pages sont ouvertes.
- Captures : `captures/agences-desktop.jpg`, `captures/agences-mobile.jpg`.

## Points d'arbitrage marketing (S2 et S3)
1. Expert : le scénario fictif (conduite du changement, 14 missions) est un exemple de travail ; ChatGPT peut le remplacer par un cas plus représentatif sans toucher au code.
2. Expert : l'offre est présentée comme « point de départ, pas un abonnement » ; formulation à valider.
3. Agences : « Votre agence définit les orientations. Vercéa vous accompagne dans leur mise en œuvre. » est reprise telle quelle du brief ; aucune promesse de gain de rentabilité ou de temps.
4. Agences : les quatre dimensions s'appuient sur l'existant (bases par client, piliers et recommandations, campagnes, validation par lien privé, planning, rapport mensuel) ; aucune capacité de diagnostic stratégique n'est évoquée.
5. Les deux pages renvoient à `/demonstrations` (lot S6) ; sans cette page, ces liens sont absents.

## Points d'arbitrage marketing (S1)
1. Signature « L'intelligence de communiquer » : affichée en kicker au-dessus du titre, à titre provisoire.
2. Entreprise : mention « Programme pilote en cours de constitution » ; à valider (pas de promesse organisationnelle).
3. Section « Fonctionnement » en quatre temps : « Vercéa propose » décrit des sujets et angles issus du profil et des sources, ce que fait le copilote aujourd'hui ; ne pas y ajouter de diagnostic stratégique (futur).
4. La FAQ de l'ancienne accueil n'est pas reprise dans cette version (à rapatrier en S8/S9 si souhaité).
5. Les métadonnées structurées (`JsonLd`) disent encore « posts LinkedIn assistés par IA » : à adapter en S9 sans figer la signature.
6. Le CTA principal mène à `/produit` (ou `/fonctionnalites` si fermée) ; le CTA secondaire à `/demonstrations` en prévisualisation (repli `/preuves`).
7. Pied de page v2 : sa phrase de présentation cite encore les « publications LinkedIn » (lot S8).

## À venir
S4 Produit et Méthode, S5 Preuves, Vérification, Scoring, S6 Démonstrations, S7 Entreprises, S8 Tarifs, À propos, Contact, S9 SEO, accessibilité, recette globale.

## S4 — Produit et Méthode (cinq pôles)
- `/produit` (`components/site/ProduitV3.js`) : Connaissance, Orientation éditoriale, Conception, Production et contrôle, Pilotage ; valeur de travail d'abord, fonctions disponibles ensuite ; encart « Ce que Vercéa ne fait pas (ou pas encore) » (diagnostic, stratégie clé en main, prévision, publication sans vous).
- `/produit/methode` (`components/site/MethodeV3.js`) : mêmes contenus (`lib/produitMethode.js`), réorganisés par pôle ; IA / Code / Vous conservés.
- Pages d'avant inchangées sans `SITE_V2`/`SITE_PREVIEW`. Captures : `captures/produit-*.jpg`, `captures/methode-*.jpg`.
- À arbitrer (ChatGPT) : intitulés des pôles et phrases de valeur ; présence de « Orientation » sans « diagnostic » ; la place des assistants IA (retirée du Produit v3, à rouvrir si souhaité).

## S5 — Preuves, Vérification, Scoring
- `/preuves` (`components/site/PreuvesV3.js`) : quatre niveaux distincts — résultats expérimentaux disponibles (E4 intégral : empreinte, gist, 70 textes, limites), mécanismes de contrôle existants (Chiffres à vérifier, contrôle de forme, relecture indépendante « en test »), corrections publiées, expériences à venir (visuellement en retrait, « Rien ici n'est un résultat »). Aucune preuve retirée ; `/preuves/test-e4` non modifiée.
- `/produit/verification` et `/scoring` : bandeau « Un mécanisme de contrôle, pas un résultat mesuré » (`BandeauNiveau`) ; le contrôle de forme est dit explicitement non-mesure de la pertinence stratégique et non-prédiction de performance. Contenus existants inchangés.
- Pages d'avant inchangées sans `SITE_V2`/`SITE_PREVIEW`. Captures : `captures/{preuves,verification,scoring}-*.jpg`.
- À arbitrer : (1) « Corrections publiées » : aucune correction datée n'existe aujourd'hui, la section décrit la règle et cite la seconde façon de compter d'E4 — à confirmer ; (2) « Expériences à venir » volontairement sans contenu précis (aucune expérience figée) ; (3) place de la relecture indépendante parmi les contrôles (statut « en test »).

## S6 — Démonstrations
- `/demonstrations` (`components/site/DemonstrationsV3.js`) : deux scénarios préparés, Expert (note de mission → angle → brouillon → contrôles → décision) et Agence (deux clients, orientations, campagne, validation client par lien privé). Ancres `#expert` et `#agence`.
- Toutes les données sont fictives et le disent (avertissement en tête, pastille « Exemple fictif · scénario préparé ») ; aucune génération sur la page ; étapes fondées sur des fonctions disponibles. Pas de captures produit réelles : à ajouter si vous en fournissez de propres (données de démonstration).
- Captures : `captures/demonstrations-*.jpg`.
- À arbitrer : personnages et entreprises fictifs (Camille Roussel, Cap Nord) ; ordre Expert puis Agence ; souhait ou non de vraies captures d'écran du produit.

## S7 — Entreprises (programme pilote)
- `/entreprises` (`components/site/EntreprisesV3.js`) : problématique, capacités éditoriales disponibles, cadre d'expérimentation, objectifs, conditions de participation, engagements vérifiés (OAuth LinkedIn sans mot de passe, dictée non conservée, validation avant envoi, ni SOC 2 ni ISO 27001), « ce que nous ne proposons pas » (SSO, droits fins, offre tarifée). CTA « Participer au programme pilote » → `/contact`.
- Aucune promesse SSO, gouvernance, certification ou tarif. Les modalités (durée, nombre de places, gratuité) ne sont pas fixées sur la page : « précisées lors de l'échange ».
- Captures : `captures/entreprises-*.jpg`.
- À arbitrer : modalités réelles du pilote à publier (durée, places, conditions financières) ; formulaire de contact dédié au pilote (aujourd'hui `/contact` générique) ; le cadre en quatre temps est une proposition de ma part ; vérification du texte de `/securite` (contenu en base, non relu ici).

## S8 — Tarifs, À propos, Contact
- Approche : ajouts légers, visibles seulement avec le nouveau site (`siteV2Actif()`) ; prix, offres, comparatif, quotas et textes existants inchangés.
- `/tarifs` : section « Quelle offre pour quel univers ? » (Expert → Essentiel/Pro, Agence → Agence, Entreprise → programme pilote) + mention « les univers ne sont pas des abonnements ». Aucun prix recopié.
- `/a-propos` : bloc « Bien communiquer commence par bien comprendre. » avec les quatre principes de la plateforme ; le contenu existant (origine, règles, FAQ, éditeur) est conservé.
- `/contact` : encart « Programme pilote Entreprise ». Formulaire inchangé.
- `lib/siteInstitutionnel.js` : `/a-propos` et `/legal` suivent désormais aussi `SITE_V2`/`SITE_PREVIEW` (avec le garde-fou « champs à compléter » conservé) : sans ces interrupteurs, comportement identique à avant.
- Captures : `captures/{tarifs,apropos,contact}-*.jpg`.
- À arbitrer : formulations des quatre principes sur À propos ; la phrase « Né d'un constat, pas d'une promesse » et l'origine E4 (garder en tête de page ou après le socle ?) ; formulaire de contact avec sujet « Programme pilote » prérempli ; mention « posts LinkedIn » encore présente dans le méta-titre Tarifs et le pied de page (S9).

## S9 — SEO, accessibilité, recette globale
- `scripts/recette-site.mjs` (manuel, demande un serveur lancé) :
  - `preview` : 16 pages en 200, un seul h1, titre unique, canonical, noindex, `lang=fr`, un `main`, images avec alt, liens et boutons nommés, pas de saut de niveau de titre, pas de débordement mobile (390 px), pas d'erreur JS, liens internes sans erreur.
  - `prod` (serveur sans `SITE_V2`/`SITE_PREVIEW`) : `/consultants-experts`, `/entreprises`, `/demonstrations` en 404, anciennes pages inchangées. Résultat du 7 décembre : les deux modes conformes.
- Défaut trouvé par la recette et corrigé : en préproduction le pied de page affichait le lien `/legal` alors que la page répondait 404 (textes légaux non lus sans `SITE_LEGAL`). `chargerOuvertures()` lit maintenant les textes légaux aussi quand le nouveau site est actif ; le garde-fou « À COMPLÉTER » est conservé.
- JSON-LD de l'accueil et signature du pied de page : texte de la refonte seulement avec le nouveau site ; sinon identique.
- SEO conservé : 18 articles du blog, URLs existantes, canonical, redirections, sitemap (vide en préproduction, complet en production), données structurées. Aucune URL supprimée ni renommée.
- Restent hors périmètre de la refonte (à arbitrer) : textes légaux « posts LinkedIn » (en base, validés par le dossier juridique), méta-titre de `/tarifs` et `LegacyHome`, e-mails transactionnels.
- Non vérifié ici : contraste automatisé (pas d'axe-core disponible hors ligne), lecteur d'écran, Core Web Vitals, préproduction réelle sur `preview.vercea.app` (à monter).

## Deuxième passe éditoriale V2

Commits : `f4d29b5` (accueil, produit, méthode, vérification, scoring), `e3707a0` (experts, agences, entreprises, contact), puis démonstrations, preuves, tarifs, à propos.
Arbitrages : « Le plus choisi » masqué en V2 via `masquerBadge` (défaut inchangé) ; ligne « Interactions LinkedIn » filtrée côté page, `lib/planFeatures.js` non touché ; contact : motifs préremplis par `?sujet=`, sans `force-dynamic` ; seconde façon de compter d'E4 présentée comme analyse de sensibilité, non comme correction ; texte de conviction de À propos rédigé par défaut, à valider.
Promesses et limites : voir `MATRICE_PROMESSES.md`.
