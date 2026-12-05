# Vercéa — Audit de préparation à la commercialisation : synthèse

Date : 2026-12-05. Audit en **lecture seule** : aucun code produit modifié, rien déployé, aucune offre, aucun tarif ni positionnement touché. Seuls des documents ont été ajoutés dans `docs/audit-commercialisation/`.

## Verdict
Le produit est fonctionnellement riche et techniquement sain (612 tests, 0 échec, build OK, isolation des clients cohérente, aucun secret dans le dépôt). Il n'est **pas prêt pour une ouverture publique** tant que les points P0 et P1 ci-dessous ne sont pas levés. Il peut en revanche accueillir des bêta-testeurs invités.

## Points bloquants
1. **`/api/generate` est utilisable sans compte et sans limite** (P0, A1). Le code le prévoit (identifiant utilisateur facultatif) : c'est peut-être un mode démonstration voulu, mais sans limite par IP le coût IA est non borné. Décision attendue de votre part.
2. Inscription sans confirmation d'e-mail, donc abus possible de l'essai gratuit (A2).
3. Pas de limite de débit IA par utilisateur sur la génération (A3).
4. `CRON_SECRET` facultatif (A5).
5. Pages légales encore à compléter et pas d'export ni de suppression de compte en libre-service (A6, A7).
6. Conformité LinkedIn (engagement automatisé, données de prospects envoyées à l'IA) et approbation Meta à obtenir avant toute promesse commerciale.

## Écarts site / produit
Le site ne mentionne ni Instagram, ni Facebook, ni le suivi des concurrents, qui existent. Aucune promesse du site relue n'est contredite par le code. Comparaison partielle (doc 07).

## Coûts
Marge brute IA confortable pour Essentiel et Pro, correcte pour Agence en usage médian. Le pire cas Agence (25 clients aux quotas maximaux) dépasse largement le prix, et la route ouverte est le principal risque financier (doc 05, estimations à recaler sur la facturation réelle).

## Livrables
| Doc | Contenu |
|---|---|
| [01](01-cartographie-fonctionnelle.md) | Cartographie fonctionnelle |
| [02](02-matrice-maturite.md) | Matrice de maturité |
| [03](03-rapport-de-tests.md) | Rapport de tests |
| [04](04-anomalies-et-risques.md) | Anomalies et risques |
| [05](05-couts-exploitation.md) | Coûts d'exploitation |
| [06](06-parcours-utilisateurs.md) | Parcours utilisateurs |
| [07](07-ecarts-site-vs-produit.md) | Écarts site / produit |
| [08](08-backlog-stabilisation.md) | Backlog de stabilisation |
| [Annexe A](annexe-A-inventaire-technique.md) | Inventaire technique généré |

## Méthode et limites
Lecture du code, exécution de la suite de tests, build, banc local avec base Postgres et IA simulée, recherche de secrets, inventaire automatique des routes.
Non vérifié : production (drapeaux, base, versions), publications réelles LinkedIn et Meta, appels IA réels, restauration de sauvegarde, test d'intrusion, tarification fournisseurs à jour.

## Journal des décisions et hypothèses
- D1 : aucune correction appliquée, conformément à la contrainte (pas de modification sans autorisation).
- D2 : la route `/api/generate` est signalée P0 par prudence, sans présumer que l'usage anonyme est une erreur.
- H1 : les tarifs fournisseurs et les profils d'usage du doc 05 sont des hypothèses.
- H2 : le site relu correspond à la version déployée.
- H3 : la colonne « garde » de l'annexe A est détectée par motifs : c'est un point de départ, pas une preuve de sécurité.
- H4 : #489 et #490 sont fusionnés mais, à ma connaissance, pas encore déployés.
- Question en suspens : le marketing peut-il confirmer que l'usage anonyme de la génération est voulu ?
