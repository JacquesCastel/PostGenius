# Préparation des lots S0 et S1 (site commercial) — sans publication, sans code applicatif

Branche : `claude/site-s0-s1-preparation-1796650000` (base : main). Cette branche ne contient, pour l'instant, que la préparation. Les corrections P0 sont dans la PR 496, séparée. Wireframe de référence : `K-wireframes-commerciaux-v3.html` (branche `claude/arbitrages-v1-1796644157`), section « 2 bis. Agences ».
Conditions de publication : produit stabilisé (P0 déployé, contenus corrigés) **et** validation marketing (ChatGPT). Textes : provisoires, jamais figés ici (D7). Charte, composants (`components/v2/Shell`, cartes arrondies, `font-display`) et URL existantes conservés.

## S0 — Socle (état des lieux dans le code)
Le mécanisme existe déjà : une page n'est ouverte que si son drapeau d'environnement vaut `"1"` (`lib/siteNav.js`, `lib/siteAgences.js`, `lib/siteAccueil.js`, `lib/siteInstitutionnel.js`). Drapeaux présents : `SITE_ACCUEIL`, `SITE_PRODUIT`, `SITE_PREUVES`, `SITE_APROPOS`, `SITE_LEGAL`, `SITE_AGENCES`, `SITE_REDIRECTIONS`.
À préparer (dans cet ordre) :
1. **Drapeaux des pages nouvelles**, sur le même modèle : `SITE_CONSULTANTS`, `SITE_DEMOS`, `SITE_ENTREPRISES` (fonctions pures `…Ouvert(env)`, 404 par défaut).
2. **`lib/siteNav.js`** : ajouter ces pages à `pagesOuvertes`, aux colonnes du pied de page et, selon la décision de navigation du wireframe, à l'en-tête ; un lien n'existe que si sa page est ouverte (principe actuel).
3. **`app/sitemap.js`** : n'inclure que les pages ouvertes.
4. **Redirections** : aucune URL existante supprimée ni redirigée (D6). `SITE_REDIRECTIONS` inchangé.
5. **Tests** (modèle `scripts/navigation.test.mjs`, `produit-pages.test.mjs`) : drapeau absent ⇒ 404 et absence du lien ; drapeau présent ⇒ lien et page ; test `promesses-desactivees` étendu aux nouvelles pages (aucune fonction désactivée promise).
6. **Gabarit de page commerciale** : réutiliser `Shell` et les classes de `app/agences/page.js` ; pas de nouveau composant sauf besoin avéré.
Critère de sortie S0 : build vert, tests verts, toutes pages fermées par défaut ⇒ rendu public inchangé (vérifié par `scripts/site-public-check.sh`).

## S1 — Page Agences
Point de départ : `app/agences/page.js` (105 lignes, fermée par `SITE_AGENCES`). Contenu actuel : quatre blocs de fonctionnalités (espace client, validation, équipe, rapport) + offre Agence ; valeurs lues dans `lib/plans.js`/`lib/agency.js` (à conserver : jamais de prix ou quota recopié).
Évolution voulue (D6) : le discours part des problèmes d'agence et valorise capitalisation de la connaissance client, singularité éditoriale, continuité brief → production, organisation multiclient, collaboration/validation, pilotage des prestations, preuves disponibles. Structure détaillée : wireframe « 2 bis ».
Travail préparé :
1. Maquette de contenu en tableau (bloc → texte provisoire → source de vérité dans le code → preuve) pour que chaque phrase soit vérifiable ; fournie à ChatGPT pour la hiérarchie des messages.
2. Réécriture de `BLOCS` et de l'en-tête de page en conservant la mise en page ; ajout des blocs « problème » et « preuves » ; lien vers `/produit/methode`, `/preuves` et (plus tard) `/demonstrations#agence`.
3. Test de contenu : aucune mention de leads notés, d'alertes de commentaires, de suggestions de réponse ni d'engagement ; offre lue depuis `PLANS`.
4. Métadonnées SEO conservées (canonical `/agences`), description à revalider avec le texte final.
Critère de sortie S1 : page relue (technique et marketing), derrière `SITE_AGENCES`, non publiée.

## Hors périmètre de cette branche
Accueil, Produit, Preuves, Consultants-experts, Démonstrations, Entreprises (lots S2 à S6) ; signature ; modification des tarifs, quotas, moteurs ; chantier C.
