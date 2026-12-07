# Programme éditorial de trois mois et backlog

Cadence proposée : **1 article tous les 10 jours (≈ 9 en 3 mois)**, après validation de la stratégie ; chaque pièce sourcée, relue, publiée sans promesse de fonction non vérifiée. Les sujets sont des **propositions**, sans estimation de trafic.

| Mois | Territoire | Article proposé (titre de travail) | Pilier lié |
|---|---|---|---|
| 1 | Fiabilité | « Comment vérifier un chiffre avant de publier : méthode en 5 étapes » | Vérification |
| 1 | Valorisation des expertises | « Transformer une étude en prises de parole : méthode pas à pas » | Consultants-experts |
| 1 | Organisation des agences | « Faire valider les posts de 10 clients sans se perdre : circuit de validation » | Agences |
| 2 | Capitalisation | « Constituer la mémoire éditoriale d'une équipe : sources, voix, ce qu'on garde » | Méthode |
| 2 | Performance | « Mesurer la communication sans se mentir : ce que mesure (et pas) une note ou des vues » | Scoring, Preuves |
| 2 | Singularité | « Écrire avec une IA sans perdre sa voix : trois garde-fous » | Méthode |
| 3 | Intelligence appliquée | « Piloter un outil de com. depuis un assistant IA (MCP) : ce qui est sûr, ce qui ne l'est pas » | Produit, Sécurité |
| 3 | Stratégie éditoriale | « Construire un plan éditorial trimestriel pour une direction de la communication » | Entreprises |
| 3 | Pratiques LinkedIn | « Ce que LinkedIn autorise et n'autorise pas dans les outils tiers » (**sous réserve de la réponse écrite de LinkedIn**) | Sécurité |

Chaque pièce : brief court, sources listées, relecture humaine, vérification des chiffres par la méthode du produit, auteur nommé.

# Backlog priorisé
P1 (avant tout nouvel article)
1. Lancer `scripts/blog-audit-export.mjs` en production → compléter l'inventaire des 18 articles (confirmer titres 14–18).
2. Relire en priorité les articles leads/commentaires/scoring/MCP/chiffres : reformuler toute promesse non tenable (retouche ciblée, validation avant).
3. Resynchroniser l'article « contrôle de forme » avec le barème actuel et `/scoring`.
4. Choisir la signature : auteur nommé (Person) ou rédaction ; ajouter bloc auteur/relecture et dates de mise à jour.
P2
5. `alt` + dimensions des images de couverture ; BreadcrumbList ; description obligatoire (résumé 120–160 car. conseillé).
6. Bloc « Lectures liées » + maillage de la section 02 ; renvois croisés 6/13 ↔ Preuves.
7. `lastModified` dans le sitemap pour les pages statiques ; test « canonical sur chaque page publique ».
8. Mesurer Lighthouse/Core Web Vitals réellement (Search Console + Umami) avant toute conclusion de performance.
P3
9. Section « Sources » standard ; glossaire (définitions réutilisables pour la GEO).
10. Page d'index par territoire (décision d'URL à valider).
11. Suivi : impressions/clics Search Console réels ; citations dans moteurs de réponse observées à la main, sans objectif garanti.

# Arbitrages
B1 Fournir le prompt directeur ; B2 lancer l'export (ou me donner le JSON) ; B3 signature des articles ; B4 cadence 1/10 jours acceptable ? B5 validation de chaque retouche d'article existant ; B6 réponse LinkedIn avant l'article « ce qu'autorise LinkedIn » ; B7 état des drapeaux SITE_* et de `SITE_REDIRECTIONS` en production.
