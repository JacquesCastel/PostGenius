# 07 — Écarts entre le site commercial et le produit

Périmètre relu : pages `fonctionnalites`, `agences`, `produit`, `tarifs`. **Cette comparaison est partielle** : elle porte sur les allégations principales, pas sur chaque phrase. Aucune modification du site ni de l'offre n'a été faite.

| Sujet | Site | Produit | Écart / action |
|---|---|---|---|
| Instagram, Facebook | Aucune mention (recherche confirmée dans les 4 pages) | Publication et statistiques livrées (#490) | Le site sous-vend. À arbitrer par le marketing, après déploiement et approbation Meta. |
| TikTok | Absent | Non implémenté | Rien à corriger. Ne pas l'annoncer. |
| Suivi des concurrents | Aucune mention | Suivi manuel (#488) | Le site sous-vend. Attention : ce n'est pas une veille automatique. |
| Posts « illimités » (Pro, Agence) | Annoncés | Aucune limite de volume dans `lib/plans.js` ; pas de limite de débit (A3) | Conforme au code, mais prévoir une clause d'usage raisonnable. |
| Plan Pro : veille, campagnes, scoring | Annoncés | Présents dans les plans ; maturité « partielle » pour campagnes et prospects | À vérifier avec un jeu de données réel avant de les mettre en avant. |
| Isolation des clients (agences) | Mise en avant | Isolation par `userId` / `agencyId` constatée à la lecture | Cohérent. Test d'intrusion non réalisé. |
| Conseils et analyses de performance | Mis en avant | Derrière des drapeaux serveur | Vérifier qu'ils sont actifs en production avant de les promettre (A13). |
| Hébergement et lieu de stockage des données | Vérification non terminée | Serveur Hetzner, base Neon (région non vérifiée) | À contrôler avant toute mention « données en Europe ». |
| Conformité RGPD | Pages légales à compléter (A7) | Pas d'export ni de suppression en libre-service (A6) | Ne pas affirmer une conformité complète à ce stade. |
| Tarifs | 19 / 49 / 129 € ; annuel = 9 mois payés | Conforme à `lib/plans.js` pour les prix et quotas relus | Tableau comparatif des pages à relire ligne à ligne. |

## Décision et hypothèses
- Aucune correction du site sans votre validation (contrainte de la mission).
- Hypothèse : les pages relues reflètent la version déployée du site.
