# 03 — Rapport de tests

## Environnement
Banc local : Postgres 16 sur 127.0.0.1:5433, application sur le port 3100 (`next start`), IA simulée (stub Anthropic). Aucun test contre la production.

## Résultats
| Contrôle | Résultat |
|---|---|
| Suite `node --test scripts/*.test.mjs` | 612 tests : 607 réussis, 5 ignorés, 0 en échec |
| Test instable | n° 257, réussit à la relance (pré-existant) |
| Compilation `next build` | OK |
| `npm audit` | 7 vulnérabilités signalées, à qualifier (A11) |
| Parcours API sur le banc | Inscription, connexion, génération, brouillon, programmation, rapports : conformes |
| Appel `/api/generate` sans session | **200** (A1, bloquant) |
| Recherche de secrets dans le dépôt | Aucun trouvé |

## Non testé (et pourquoi)
- Publication réelle LinkedIn, Instagram, Facebook : pas d'accès aux comptes ni aux API depuis le banc.
- Appels IA, transcription et génération d'images réels : simulés.
- Rendu visuel du calendrier et de la cloche pour un utilisateur non administrateur : le compte du banc est super administrateur.
- Restauration de sauvegarde, charge, et état des drapeaux en production.

## Remarques
- Les tests sont surtout unitaires et par assertion sur le code source ; il n'y a pas de test de bout en bout automatisé ni de CI (A12).
- Les tests Node ne peuvent pas importer de modules relatifs sans extension : certains tests vérifient donc le code source plutôt que le comportement.
