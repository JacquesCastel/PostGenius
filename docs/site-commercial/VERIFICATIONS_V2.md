# Vérifications V2 (recette locale)

- **Tests** : `node --test scripts/*.test.mjs` → tous réussis (un test d'identifiants aléatoires s'est montré instable une fois, vert aux relances).
- **Liens** : recette `scripts/recette-site.mjs` en préproduction et en production simulée ; seul lien en échec attendu : l'article de blog, stocké en base (vide en local et en préproduction).
- **SEO** : titres, descriptions, canonical, JSON-LD (FAQPage échappé), métadonnées racine et OG/Twitter harmonisés sur « communication éditoriale » en V2 ; LinkedIn reste cité comme canal ; préproduction non indexable ; 18 articles et redirections non touchés.
- **Responsive** : recette 390 px : un débordement (empreinte sur Preuves) corrigé.
- **Accessibilité** (`scripts/recette-a11y.mjs`, mesure approchée) : navigation clavier sans piège ni focus invisible sur 13 pages ; trois contrastes insuffisants corrigés (numéros décoratifs, étiquette « Fiabilité »).
- **Limites** : pas de captures produit réelles ; pas d'audit lecteur d'écran ; contrastes sur dégradés non mesurés.
