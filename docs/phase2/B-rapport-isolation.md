# Chantier B — Rapport d'isolation interclients

Date : 2026-12-05. Banc local (Postgres, IA simulée), aucun accès à la production.

## Méthode
- `scripts/isolation-bench.mjs` : crée des comptes de plusieurs profils (deux clients indépendants, deux agences avec propriétaires, collaborateurs à accès restreint, support) et rejoue sur chaque route de l'API des requêtes d'un profil visant les objets d'un autre (lecture, modification, suppression). Une fuite est détectée par réponse contenant des marqueurs de l'autre espace, ou par modification constatée par comparaison d'instantanés (pas seulement par code HTTP). Les droits légitimes des agences sur leurs propres clients sont déclarés (`AGENCY_RIGHTS`) pour éviter les faux positifs.
- `scripts/isolation-prompts-bench.mjs` : exécute les routes qui construisent des invites IA, avec un substitut du fournisseur qui capture les requêtes, et vérifie qu'aucune donnée marquée d'un autre espace n'y figure.

Domaines couverts : base de données (posts, brouillons, sources, contacts, concurrents, leads), fichiers et médias, liens d'approbation et de rapport, mémoire éditoriale, contextes d'IA.

## Résultats
| Test | Volume | Fuites | Autres |
|---|---|---|---|
| Attaques interclients | 2 610 | **0** | 2 610 bloquées, 0 erreur 5xx, 0 cas à examiner |
| Contrôles positifs (l'accès légitime fonctionne) | 48 | — | 43 joignables |
| Contenu des invites IA | 35 appels | **0** | 21 appels contenant bien des données propres |

Par type d'appel (invites) : génération de post 7/7 avec données propres, génération avec variantes 7/7, recommandations du copilote 7/7, questions de campagne 0/7, suggestion de sources 0/7.

## Limites (à lire avant de conclure)
1. Contrôles positifs incomplets : 5 routes sur 48 non joignables (la publication réseaux exige un `NetworkPost` préparé, non semé).
2. Questions de campagne et suggestion de sources : les invites n'ont pas inclus de données propres, donc l'absence de fuite y est une preuve faible.
3. Fichiers et médias servis par URL à capacité (nom aléatoire de 80 bits pour les médias) : **conception voulue** (Meta exige des URL publiques). Une URL connue donne accès au fichier ; elle n'est pas devinable.
4. Les compteurs de limitation sont en mémoire (mono-instance).
5. Le plafond d'agence n'est testé qu'au niveau unitaire ; les e-mails d'alerte ne sont pas testés (pas de SMTP).
6. Sous-traitant à documenter : remove.bg (traitement d'images), à ajouter au registre (chantier C).

## Conclusion
Aucune faille d'isolation interclient détectée dans le périmètre testé. Aucun élément à reporter qui compromettrait la confidentialité des données d'un pilote. Les limites 1 et 2 sont à renforcer avant l'ouverture commerciale.
