# Tableau de suivi des consommations et des coûts IA

Source unique : registre `AiCall` (chantier E). Lecture : `GET /api/admin/ai-costs?days=30` (JSON) ou `&format=csv` (coûts par fonctionnalité), administrateurs seulement. Les coûts sont des **estimations** (tarifs configurés dans `lib/aiPricing.js`) à recaler sur la facturation réelle des fournisseurs.

## À remplir chaque semaine pendant le pilote
| Date | Dépense du jour (€) | % du plafond 20 € | Alerte reçue (50 / 80 / 100) | Appels en échec | Espace le plus consommateur (pseudonyme) | Fonctionnalité la plus coûteuse | Médiane / 90e centile par espace (€) | Écart avec la facturation fournisseur (€) | Décision |
|---|---|---|---|---|---|---|---|---|---|
| | | | | | | | | | |

## Indicateurs cumulés à relever à la fin du pilote
| Indicateur | Où le lire |
|---|---|
| Coût moyen des 7 premiers jours d'un espace (médiane, 90e centile) | `ai-costs` → coût de parcours |
| Coût par fonctionnalité (génération, campagnes, connaissances et médias, recommandations, automatique) | `ai-costs` → fonctionnalités, ou CSV |
| Coût par agence et cumul mensuel | `ai-costs` → agences |
| Coût IA par participant du pilote | `GET /api/admin/pilot-metrics` → `aiCostEur` |
| Nombre de refus par plafond (503) | `ai-costs` → appels bloqués |

## Règles de lecture
Un espace au-dessus du 90e centile pendant plusieurs semaines est à examiner avant l'ouverture commerciale ; le plafond d'agence mensuel doit être fixé d'après ces valeurs (décision à vous). Limites connues : le coût du copilote automatique n'est pas rattaché à un espace ; le coût d'une campagne précise n'est pas isolé (voir `E-instrumentation-economique.md`).
