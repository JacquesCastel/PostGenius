# 08 — Backlog de stabilisation priorisé

Rien ici n'est du développement de fonctionnalité : ce sont des corrections, de la documentation et des décisions. Chaque ligne exige votre autorisation avant exécution, et tout déploiement aussi.

## P0 — avant toute communication publique
| # | Action | Réf. | Effort |
|---|---|---|---|
| 1 | Protéger `/api/generate` (session + quota) | A1 | petit |

## P1 — avant ouverture commerciale
| # | Action | Réf. | Effort |
|---|---|---|---|
| 2 | Confirmation d'e-mail avant l'essai | A2 | moyen |
| 3 | Limite de débit IA par utilisateur | A3 | petit |
| 4 | `CRON_SECRET` obligatoire en production | A5 | petit |
| 5 | Compléter les pages légales (vous) puis revue juridique | A7 | vous |
| 6 | Procédure RGPD d'export et de suppression (manuelle d'abord) | A6 | petit puis moyen |
| 7 | Décision sur un plafond global Agence | A4 | décision |
| 8 | Qualifier la conformité LinkedIn de l'engagement automatisé et des données de prospects envoyées à l'IA | doc 04 | analyse |
| 9 | Déployer #489 et #490, configurer Meta et déposer la revue d'application | doc 04 | vous |

## P2 — dans les semaines suivantes
| # | Action | Réf. |
|---|---|---|
| 10 | CI minimale (tests + build) | A12 |
| 11 | Invalidation des sessions au changement de mot de passe | A10 |
| 12 | CSP en mode rapport | A9 |
| 13 | Qualifier les 7 alertes `npm audit` | A11 |
| 14 | Test de restauration de sauvegarde | A14 |
| 15 | Documenter l'état des drapeaux de production | A13 |
| 16 | Limitation de débit partagée si passage à plusieurs instances | A8 |
| 17 | Suivi des jetons Meta et reconnexion guidée | A16 |

## P3
| # | Action | Réf. |
|---|---|---|
| 18 | Nettoyer le dossier `undefined/`, mettre à jour le README, renommer le paquet | A15 |

## Recommandation globale
Ne pas ouvrir l'inscription publique avant les points 1 à 4 et 5. Le produit peut être présenté à des bêta-testeurs invités dès la correction du point 1.
