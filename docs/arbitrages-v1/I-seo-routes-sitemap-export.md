# I — SEO, anciennes routes, sitemap et export des contenus en base

**Rien n'est modifié.** Ce document répond au §7 de votre contre-analyse : territoires, export en lecture seule avec procédure soumise à autorisation, vérification des anciennes routes et des redirections prévues, confrontation du sitemap (33 URLs) au code **sans déduire la production des drapeaux du dépôt**.

## 1. Sitemap : ce que dit le code, ce que je ne sais pas
**Réserve importante : la liste de vos 33 URLs ne figure pas dans ce que j'ai reçu** (aucune pièce jointe visible de mon côté). Je ne peux donc pas la confronter ligne à ligne ; je donne la construction du plan du site par le code et la méthode de confrontation.

| Composant (`app/sitemap.js`, `lib/siteNav.js`) | URLs | Condition |
|---|---|---|
| Pages fixes (`PAGES`) | `/`, `/fonctionnalites`, `/comment-ca-marche`, `/scoring`, `/tarifs`, `/blog`, `/contact`, `/mentions-legales`, `/cgu`, `/confidentialite`, `/securite`, `/privacy-policy` = **12** | Toujours, **sauf** une page redirigée (`cibleRedirection`) : `/fonctionnalites`, `/comment-ca-marche`, `/mentions-legales`, `/cgu`, `/confidentialite` sont **retirées** si `SITE_REDIRECTIONS=1` et si leur destination est ouverte |
| Pages à drapeau (`pagesPlanDuSite`) | `/produit`, `/produit/methode`, `/produit/verification` (si `SITE_PRODUIT`) ; `/preuves`, `/preuves/test-e4` (`SITE_PREUVES`) ; `/a-propos` (`SITE_APROPOS` et champs remplis) ; `/legal` (`SITE_LEGAL` et plus de « À COMPLÉTER ») ; `/agences` (`SITE_AGENCES`) = **jusqu'à 8** | Chaque drapeau ; certaines ouvertures ont une garde sur le contenu |
| Articles | `/blog/<slug>` pour chaque `Article` avec `published = true` | État de la base |
**Arithmétique** : 12 + 8 + 18 articles − 5 pages redirigées = **33**. Ce total est *compatible* avec « tous les drapeaux ouverts, redirections actives, 18 articles publiés » ; **il est aussi atteignable par d'autres combinaisons** (autre nombre d'articles publiés, certaines pages fermées). Je ne retiens donc **aucune** conclusion sur l'état de production à partir du nombre.
**Absents du plan du site, volontairement** (code) : `/privacy` (redirige), `/beta`, `/demo-editoriale`, `/motion` (noindex), `/app`, `/valider/*`, `/rapport/*`, `/reset-password`, `/verify-email`, `/api/*`.
**Méthode de confrontation (lecture seule)** : `scripts/site-public-check.sh https://vercea.app` — lit `robots.txt`, extrait les URLs de `sitemap.xml`, puis pour chacune : code HTTP, redirection, canonical, noindex, nombre de `<h1>`, titre ; teste aussi les adresses historiques. Sortie à me transmettre ; **je comparerai alors ligne à ligne** avec votre liste de 33 et avec ce document. Essayé en local sur un faux site (2 URL) : le script fonctionne ; non lancé contre vercea.app (pas de réseau ici).

## 2. Anciennes routes et redirections prévues
| Adresse | Mécanisme (code) | Destination | Contenu de destination : ce qui est retrouvé / perdu |
|---|---|---|---|
| `/fonctionnalites` | `redirigerSiNecessaire` → `permanentRedirect` **308** si `SITE_REDIRECTIONS=1` et `/produit` ouverte | `/produit` | **Perdu sur la destination** : veille connectée, module Événements, carrousels/sondages, détail de chaque fonction (la page historique a 20 sections ; `/produit` en a 6 blocs). Retrouvé : base de connaissances, dictée, seconde vie, coach, campagnes, publication, équipe/clients, assistants IA |
| `/comment-ca-marche` | idem | `/produit/methode` | **Intention différente** : l'ancienne page est un parcours en 10 étapes, de l’inscription au coach ; la destination décrit « qui fait quoi » (IA/code/vous). Le parcours d'accueil (rejoindre, connecter LinkedIn, premier post) n'existe nulle part ailleurs |
| `/mentions-legales`, `/cgu`, `/confidentialite` | idem | `/legal#mentions`, `#cgu`, `#confidentialite` | Les ancres existent (`app/legal/page.js` : ids `mentions`, `cgu`, `confidentialite`) ; contenu identique (mêmes `getFooterPage`). `/legal` ne s'ouvre que sans « À COMPLÉTER » |
| `/privacy-policy`, `/privacy` | **Jamais redirigées** (`JAMAIS_REDIRIGEES`) ; `/privacy` renvoie vers `/privacy-policy` par `redirect()` (réponse temporaire 307, pas 308) | — | Adresse déclarée à LinkedIn : à ne pas toucher |
| Anciens slugs d'articles (2) | `app/blog/[slug]/page.js` : si le slug n'existe pas ou n'est pas publié, `permanentRedirect` vers le slug actuel (`lib/blogRedirections.js`) | `/blog/nouveau-pilotez-vercea-depuis-…`, `/blog/c-est-quoi-vercea-…` | Fonctionne **seulement** si l'article de destination est publié ; test `blog-redirections.test.mjs` |
**Ce que je ne peux pas confirmer** : si `SITE_REDIRECTIONS` est actif (le script public ci-dessus le dira : code 308 ou 200 sur `/fonctionnalites`). **Recommandation [R]** : avant d'activer les redirections, soit enrichir `/produit` des fonctions perdues (veille, événements, carrousels) et placer le parcours « démarrer » ailleurs (par ex. dans `/produit` ou l'accueil), soit corriger ces deux pages (plan P0) et ne rediriger que plus tard. **Décision [D]**.

## 3. Audit SEO/GEO (rappel et ajouts)
Constats déjà documentés (Lot 04) et **inchangés** : canonical présents sur les pages publiques relevées ; robots correct ; sitemap dynamique ; JSON-LD `Article` (auteur = Organisation) ; pas de BreadcrumbList ; `alt=""` sur les couvertures ; pas de section Sources ; date de mise à jour non affichée. Ajouts du contrôle de ce lot :
- `/privacy` : redirection temporaire (307) — sans conséquence tant qu'elle n'est pas indexée.
- Le titre racine de `app/layout.js` (« Vercéa — Générateur de posts LinkedIn ») s'applique aux pages sans métadonnées propres : à aligner avec le positionnement (tâche H) ; **la signature « L'intelligence de communiquer » étant provisoire, elle ne doit pas entrer dans les métadonnées**.
- GEO : aucune promesse de présence dans les AI Overviews ou moteurs de réponse ; leviers sobres uniquement (réponse directe en tête d'article, définitions, auteur, sources, preuves publiques).
- Aucune donnée de volume, position ou trafic n'a été utilisée.

## 4. Export en lecture seule des contenus éditables : procédure soumise à autorisation
**Périmètre** : (a) tous les articles (publiés ou non) : titre, résumé, couverture, contenu complet, dates, empreinte ; (b) contenus de page éditables : `SiteContent` clés `landing` et `page-*` (CGU, confidentialité, mentions, sécurité). **Exclus** : comptes, messages de contact, sources, posts, jetons, tout ce qui touche à une personne.
**Outils prêts (non exécutés)** : `scripts/export-contenus-editables.mjs` (refuse de tourner sans `EXPORT_AUTORISE=oui` ; n'utilise que `findMany` sur `Article` et `SiteContent` ; test automatisé `scripts/export-contenus-editables.test.mjs` : 4/4 verts, vérifie l'absence d'écriture, les deux seuls modèles lus, le garde-fou et l'absence de données personnelles) ; `scripts/blog-audit-export.mjs` (variante d'audit) ; `scripts/prod-survey.sh` (relevé des réglages, déjà existant).
**Procédure** :
1. **Autorisation explicite** de votre part, par message : « Autorisé : export des contenus éditables ». Sans ce message, rien n'est lancé.
2. **Exécution par vous** sur le serveur (je n'ai aucun accès) :
   ```bash
   cd /opt/postgenius && git log -1 --format=%H scripts/export-contenus-editables.mjs
   EXPORT_AUTORISE=oui docker compose exec -T -e EXPORT_AUTORISE=oui app node --input-type=module - < scripts/export-contenus-editables.mjs > export-contenus.json
   chmod 600 export-contenus.json && sha256sum export-contenus.json
   ```
3. **Transmission** : le fichier m'est remis par vous (il ne contient ni secret ni donnée personnelle ; les articles sont publics ou à publier). Il n'est pas commité dans le dépôt.
4. **Vérification** : l'empreinte SHA-256 de chaque article et contenu permet de contrôler l'intégrité ; je compare le contenu en base au code par défaut (écarts) et j'alimente le registre (document C) et l'inventaire éditorial.
5. **Suppression** : le fichier exporté est supprimé du serveur après transmission ; aucune copie conservée dans le dépôt.
6. **Option de sécurité renforcée** : exécuter avec un rôle de base **en lecture seule** (SELECT sur `Article` et `SiteContent`) si vous en avez un ; non requis (le script est en lecture seule par construction et par test).
**Rappel** : je n'ai pas d'accès à la production. Les corrections de textes en base (P0) ne se font **qu'après** cet export et votre autorisation distincte.

## 5. Trois territoires éditoriaux prioritaires
| Territoire | Pilier cible | Articles existants (Lot 04, à confirmer par l'export) | Trou |
|---|---|---|---|
| **Connaissance et intelligence éditoriale** | `/produit`, `/produit/methode` | `posts-linkedin-partir-de-ce-que-vous-savez`, `profil-redaction-linkedin`, `veille-linkedin-contenu`, article MCP (« pilotez Vercéa depuis… ») | Capitalisation de la connaissance d'une organisation (hors posts) |
| **Pertinence, fiabilité et vérification** | `/produit/verification`, `/preuves`, `/scoring` | article E4 (« Une IA… invente-t-elle des faits ? »), `score-engagement-linkedin` (contrôle de forme), articles leads/commentaires **à relire** | « Pertinence » (distinction fiabilité vs pertinence vs forme) |
| **Organisation et performance des agences** | `/agences` | aucun spécifique (`campagne-linkedin-ia`, `programmer-posts-linkedin`, `publier-regulierement-linkedin` partiels) | Territoire **vide** |
**Programme de trois mois (propositions de sujets, sans estimation de trafic)** — 3 par territoire :
| Mois | Territoire | Sujet proposé |
|---|---|---|
| 1 | Fiabilité | « Comment vérifier un chiffre avant de publier : une méthode en cinq étapes » |
| 1 | Agences | « Du brief à la publication : organiser la validation d'un client » |
| 1 | Connaissance | « Capitaliser ce que l'on sait d'un client : ce qu'on conserve, ce qu'on laisse » |
| 2 | Fiabilité | « Forme, fiabilité, pertinence : trois contrôles qu'il ne faut pas confondre » |
| 2 | Agences | « Mémoire client : ce qu'une agence doit conserver entre deux missions » |
| 2 | Connaissance | « Donner à un outil d'IA le contexte d'un client sans perdre sa singularité » |
| 3 | Fiabilité | « Ce qu'un test d'invention de faits peut et ne peut pas dire » (E4 et limites) |
| 3 | Agences | « Mesurer la rentabilité d'un compte éditorial : quels indicateurs, quelles limites » |
| 3 | Connaissance | « Piloter un outil de communication depuis un assistant IA : brouillons seulement » |
Chaque pièce : auteur nommé (décision D6), sources listées, relecture, aucun chiffre non sourcé, aucune promesse de fonction désactivée. **Aucune modification massive des 18 articles** ; les retouches éventuelles sont ciblées, une par une, après export.

## 6. Décisions [D]
a. Autoriser l'export (§4) ? b. Lancer le contrôle public (`site-public-check.sh`) et me transmettre la sortie ? c. Redirections : enrichir `/produit` d'abord, corriger d'abord, ou activer maintenant ? d. Signature des articles. e. Me transmettre la liste des 33 URLs si elle existe sous forme de fichier.
