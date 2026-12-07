# Audit SEO et GEO (code du dépôt ; constat, pas de mesure de trafic)

| Sujet | Constat dans le code | Gravité | Action |
|---|---|---|---|
| Titres/métadonnées | Article : `title` = « {titre} — Vercéa », `description` = résumé (peut être vide → pas de description) ; racine : titre « Générateur de posts LinkedIn » (étroit, à revoir avec Lot 01). Longueur titre/résumé non contrôlée | moyenne | Contrôler `titleLen`/`excerptLen` via l'export ; fixer des bornes à la saisie admin |
| Canonical | Présent sur blog, liste, produit, agences, à-propos, légal, accueil, bêta ; **à confirmer** sur chaque page statique (comment-ca-marche, scoring, fonctionnalités, tarifs, contact, sécurité : présents) | faible | Test source-string « toute page publique a un canonical » |
| Sitemap | `app/sitemap.js` : pages fixes sans `lastModified` ; articles avec `updatedAt` (sert aussi aux retouches sans changement de fond) ; articles via mémoire cache ; priorités arbitraires | faible | Ajouter `lastModified` pertinent aux pages ; ne pas gonfler `updatedAt` |
| robots.txt | `allow /`, `disallow /app /api/ /valider/ /rapport/ /reset-password` + sitemap : correct. Pages `noindex` : `/beta`, `/demo-editoriale`, `/motion` | OK | Vérifier que `/beta` noindex est voulu |
| Indexabilité | Brouillon → `notFound`, mais `generateMetadata` renvoie un titre « Article » : sans effet (404) | faible | — |
| Hiérarchie des titres | H1 = titre ; corps en Markdown (`##`…). Risque : un `#` dans le corps = second H1 (l'export le détecte) | moyenne | Vérifier via `h1InBody` |
| Données structurées | `Article` (headline, dates, image, auteur = **Organization** Vercéa), `Organization` et `SoftwareApplication` sur l'accueil. Pas de `BreadcrumbList`, pas de `Person` auteur, pas de `Blog`/`ItemList` sur la liste, pas de `FAQPage` | moyenne | Auteur nommé (Person) **seulement si une personne réelle accepte** ; BreadcrumbList ; pas de FAQ factice |
| Redirections | 2 anciens slugs → `permanentRedirect` (code) ; redirections de domaine gérées par `SITE_REDIRECTIONS` (état prod à confirmer) | OK | Test existant ; ne pas en ajouter sans plan |
| Performance/accessibilité | **Images de couverture : `alt=""`** (non décoratives en général) ; pas de largeur/hauteur → décalage de mise en page possible ; rendu Markdown côté serveur | moyenne | `alt` = titre ou champ dédié ; dimensions ; **non mesuré** (aucun Lighthouse exécuté ici) |
| Auteurs et sources | Aucun auteur nommé, pas de relecteur, pas de section « Sources » ; dates publication/mise à jour affichées partiellement (date de publication seulement) | **haute (GEO/crédibilité)** | Bloc « Auteur et relecture », date de mise à jour visible, section Sources par article |
| GEO (moteurs de réponse) | Rien n'est garanti. Leviers raisonnables : réponses directes en tête d'article (« En bref »), définitions claires, faits sourcés, auteur identifié, données structurées exactes, preuves publiques (`/preuves`) | — | Voir backlog ; aucune promesse de citation |
