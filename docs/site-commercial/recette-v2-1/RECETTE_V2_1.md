# Recette V2.1 : résultats (locale, 8 décembre 2026)

Branche `feature/vercea-commercial-website-v2`. Aucun merge, aucun déploiement, aucun accès à la production ni à la base.
**Cette recette est locale : elle simule la production par un build sans interrupteur, elle ne la remplace pas.**

## 1. Tests automatiques (`node --test scripts/*.test.mjs`)

| Total | Réussis | Échoués | Ignorés |
|---|---|---|---|
| 716 | 711 | 0 | 5 |

**Les 5 tests ignorés** : quatre tests « base de test » (audits n° 1 à 3 et script de relance) exigent `AUDIT_TEST_DATABASE_URL`, volontairement non défini ici pour ne jamais toucher une base réelle ; un test « données réelles du témoin D » est marqué SKIP par conception (dépend de données E4 absentes de l'environnement). Ils ne couvrent pas le site commercial. **À rejouer sur une base de test dédiée** avant production si Jacques le souhaite.

**Test instable (e4-anonymize)** : échec d'environ 7 % des exécutions. Cause : l'identifiant aléatoire du jeu d'essai pouvait contenir par hasard un code de condition (AN, BN, CN), ce qui faussait l'assertion. Corrigé : tirage déterministe et assertion structurelle. Cause réelle du test, pas de l'anonymisation. Rejoué à plusieurs reprises sans échec.

## 2. Deux configurations

| Configuration | Résultat |
|---|---|
| **Ancien site, sans interrupteur** (build sans `SITE_PREVIEW`, port 3301) | `recette-site.mjs prod` : conforme sur 16 pages. `/consultants-experts`, `/entreprises`, `/demonstrations` répondent 404 ; `/` et `/tarifs` servent l'ancien contenu inchangé (l'ancien badge « Le plus choisi » y figure toujours, c'est attendu) ; `robots.txt` autorise l'indexation comme avant. `/a-propos` répond 404 sans interrupteur : page nouvelle, absente de l'ancien site. |
| **Nouveau site, avec interrupteurs** (`SITE_PREVIEW=1 SITE_V2=1`, port 3300) | 15 pages ouvertes ; 1 échec détecté puis corrigé (saut de titre h1 → h3 sur `/produit/verification`, cartes passées en h2). |

## 3. Contrôles transversaux (nouveau site)

| Contrôle | Résultat |
|---|---|
| Liens | Aucun lien interne cassé. Les liens vers les articles de blog sont évalués sans base (`RECETTE_SANS_BASE=1`) ; le lien vers l'article de correction n'apparaît que s'il est publié. **À vérifier en préproduction avec la base réelle** |
| SEO | `SEO_RELEVE.md` : titre, description, canonical, robots, h1, JSON-LD par page. Titre de l'accueil aligné sur « L'intelligence de communiquer » |
| Indexation de la préproduction | `robots.txt` : `Disallow: /` ; sitemap vide ; meta robots « noindex, nofollow, nocache » sur les 15 pages ; en-tête `X-Robots-Tag` prévu par `Caddyfile.preview.exemple` (**à vérifier sur le serveur de préproduction**) |
| Responsive | Captures desktop (1280) et mobile (390) des 15 pages ; aucun débordement horizontal détecté après correction de /preuves (empreinte SHA) |
| Accessibilité | Navigation clavier sans arrêt dépourvu d'indicateur ; contrastes conformes AA sur les 13 pages mesurées ; hiérarchie des titres corrigée |
| Captures produit | **Non réalisées** : voir `CAPTURES_PRODUIT_PREREQUIS.md`. Aucune maquette n'est présentée comme capture |

## 4. Limites de la recette

- Pas d'accès à la base : contenus éditables (légaux, Sécurité, FAQ, articles) non rapprochés de leur état réel.
- Pas d'accès à vercea.app depuis cet environnement : le comportement de l'ancien site réel n'est pas observé, seulement simulé.
- Textes validés par relecture, pas par un juriste.
- Les captures reflètent un build local ; rebâtir avant toute nouvelle revue.
