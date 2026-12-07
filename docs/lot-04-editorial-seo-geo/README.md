# Lot 04 — Stratégie éditoriale, SEO et GEO (PROPOSITION ; aucun article modifié, supprimé ou republié)

## Limites de cet audit (à lire d'abord)
- Les articles vivent **en base de données** (`Article`), pas dans le dépôt. Le sitemap du 5 décembre 2026, la liste exacte des 18 articles, leur texte actuel et leur état (publié/brouillon) **ne sont pas accessibles depuis cet environnement** (pas de base, pas de réseau vers le site).
- Ce qui est **vérifié** : le code du blog, des métadonnées, du sitemap, de robots, des redirections (dépôt) ; les titres/résumés d'origine de 12 articles retrouvés dans les scripts de publication (`scripts/publish-blog-*.mjs`, `blog-renommer-produit.mjs`), qui **ont pu être modifiés depuis** (renommage, « contrôle de forme », alignement).
- Ce qui est **non vérifié** : les 6 autres articles (dont ceux sur leads, commentaires, scoring, MCP, contrôle des chiffres : titres et texte à confirmer).
- Remède : `scripts/blog-audit-export.mjs` (lecture seule) à lancer sur le serveur ; son JSON complète l'inventaire sans rien réécrire.
- Aucun volume de recherche, position ou trafic n'est cité ; aucune présence dans les AI Overviews ou moteurs de réponse n'est promise.
- « Prompt directeur Vercéa » toujours introuvable : référentiel reconstitué.

Contenu : `01-inventaire-editorial.md`, `02-cartographie-et-maillage.md`, `03-audit-seo-geo.md`, `04-programme-3-mois-et-backlog.md`.
