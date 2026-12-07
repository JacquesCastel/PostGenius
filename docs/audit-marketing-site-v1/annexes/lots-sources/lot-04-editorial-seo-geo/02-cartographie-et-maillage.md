# Cartographie sémantique et plan de maillage

Piliers = pages Produit/Méthode/Vérification/Preuves + pages segment du Lot 03. Les articles sont des satellites ; chaque territoire a 1 article « pilier » à écrire (tiré du programme) et reprend les existants.

| Territoire | Intention dominante | Existant (n°) | Pilier cible (page vers laquelle lier) |
|---|---|---|---|
| Stratégie éditoriale | informationnelle | 3, 4 (partiel) | `/produit/methode` |
| Intelligence appliquée à la communication | informationnelle | 12 (MCP), 11 | `/produit` |
| Capitalisation des connaissances | informationnelle | 7 | `/produit/methode` |
| Singularité des prises de parole | informationnelle | 2, 7, 8 | `/produit/methode` |
| Fiabilité et vérification | informationnelle/preuve | 13, 6 | `/produit/verification`, `/preuves` |
| Organisation des agences | commerciale | **aucun** | `/agences` |
| Valorisation des expertises | commerciale | 7 (partiel) | `/consultants-experts`, `/entreprises` (Lot 03) |
| Performance de la communication | informationnelle | 6, 5 (partiel) | `/scoring`, `/preuves` |
| Pratiques LinkedIn | informationnelle | 1, 2, 3, 4, 5, 8, 9 | `/produit` |

Trous : **Organisation des agences** (0 article), **Valorisation des expertises** (partiel), **Performance** (pas de mesure hors note de forme).

## Règles de maillage
1. Chaque article : 1 lien vers sa page pilier + 1 vers l'article le plus proche + 1 CTA (essai ou contact selon segment) ; ancres descriptives, pas « cliquez ici ».
2. Articles 13 et 6 ↔ `/preuves/test-e4`, `/produit/verification`, `/scoring` (renvoi bidirectionnel).
3. Pages piliers → 2–3 articles « pour aller plus loin » (bloc « Lectures liées », lien conditionné à l'ouverture de la page).
4. Aucun lien vers une page non ouverte (cohérent avec `navEntete`).
5. Dans le corps, utiliser des liens relatifs `/…` (déjà le cas) ; éviter les liens vers anciens noms de domaine.
6. Le blog n'est pas dans l'en-tête de la nouvelle navigation au-delà de « Blog » : ajout d'un index par territoire (page `/blog` filtrée) à arbitrer, **sans** nouvelle URL tant que non validé.
