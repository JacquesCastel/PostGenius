# Chantier E — Instrumentation économique et plafonds de dépense

## Principe
Un seul point de mesure : le garde central `lib/aiGuard.js`, qui voit **tous** les appels sortants vers Anthropic et OpenAI (routes, tâches planifiées, imports). Aucune route n'a été modifiée, et le moteur « gelé » de la démonstration non plus (décision C1 du journal). Le garde consulte `lib/aiLedger.js` **avant** chaque appel (réservation de budget) et **après** (coût réel lu dans l'« usage » renvoyé par le fournisseur). Si le registre lui-même échoue, l'appel part comme avant : l'instrumentation ne peut pas casser une fonctionnalité.

## Ce qui est mesuré (table `AiCall`, un enregistrement par appel)
| Demande | Couvert | Comment |
|---|---|---|
| Coût par utilisateur et par espace client | Oui | `userId` = espace effectif (le client ouvert en mode agence), déduit du cookie de session de la requête en cours |
| Coût par agence, cumul mensuel | Oui | `agencyId` déduit de l'espace ; cumul mensuel dans le rapport et dans le plafond |
| Coût par fonctionnalité | Oui | route appelante sans identifiants (`/api/generate`, `/api/events/:id/generate`…), regroupée en rubriques ; tâches automatiques étiquetées `/job/…` |
| Coût par fournisseur et modèle | Oui | `provider`, `model`, `operation` |
| Jetons entrants et sortants | Oui | `inputTokens`, `outputTokens` |
| Nombre d'appels | Oui | une ligne par appel |
| Nouvelles tentatives | **Indirect** | Une nouvelle tentative est un appel comme un autre côté garde ; elle consomme du budget. L'indicateur est le nombre d'appels **en échec** (réseau, 429, 5xx) par fonctionnalité (`failedCalls`). Distinguer précisément une nouvelle tentative d'un appel normal exigerait de modifier chaque appelant. |
| Images et transcription | Oui (estimation) | Image : `AI_PRICE_IMAGE_USD` par image renvoyée. Transcription : forfait `AI_PRICE_AUDIO_CALL_USD` par appel, car la durée n'est pas visible par le garde ; le journal existant `UsageEvent` conserve les secondes transcrites pour recaler cette estimation |
| Traitements automatiques | Partiel | Pilote automatique des campagnes étiqueté et rattaché à l'espace ; copilote automatique étiqueté (`/job/copilote-automatique`) mais **sans espace** (son code est gelé, voir C2 du journal) (`runWithAiContext`). Les autres tâches (rapports, analyse de sources importées en arrière-plan…) apparaissent sous « automatique » sans espace |
| Coût complet d'un parcours | Approximation | « Coût des 7 premiers jours d'un espace créé dans la période » (médiane et 90e centile) |
| Coût de construction d'une campagne | **Non attribué par campagne** | Disponible par rubrique « campagnes » et par espace ; l'attribution à une campagne précise exigerait de modifier les routes de campagne |
| Coût d'enrichissement de la base de connaissances | Oui | rubrique « connaissances et médias » |
| Recommandations et traitements automatiques | Oui | rubriques « recommandations et coach » et « automatique » |
| Consommations médianes et élevées | Oui | médiane, 90e centile et maximum par espace et par mois |

Lecture : administrateurs seulement, `GET /api/admin/ai-costs?days=30` (JSON) ou `&format=csv` (coûts par fonctionnalité). Les coûts sont des **estimations** d'après des tarifs configurés (hypothèses, `lib/aiPricing.js`), à recaler sur la facturation des fournisseurs.

## Plafonds
| Plafond | Réglage | Comportement |
|---|---|---|
| **Global quotidien**, tous fournisseurs et traitements | `AI_DAILY_BUDGET_EUR`, **20 € par défaut**, 0 = désactivé | Au-delà, tout nouvel appel IA reçoit un refus (503, message en français) jusqu'au lendemain (jour de Paris) |
| **Par agence, mensuel** | `AGENCY_AI_MONTHLY_BUDGET_EUR` (défaut général) ou `Agency.aiMonthlyBudgetEur` (valeur propre) | **Inactif tant qu'aucune valeur n'est fixée.** Aucun quota commercial n'est modifié. **Son activation est obligatoire avant l'ouverture commerciale** ; valeurs à fixer ultérieurement. Un avertissement est journalisé au démarrage en production tant qu'il est absent |
| Limites de débit par espace | `GEN_LIMIT_PER_MIN` (10), `GEN_LIMIT_PER_DAY` (100) | Chantier A ; distinctes des quotas commerciaux |

**Appels simultanés.** Chaque appel en cours réserve son pire cas (jetons d'entrée estimés d'après la taille de la requête, sortie au maximum autorisé) avant de partir ; la réservation est remplacée par le coût réel à la réponse. Dix appels lancés en même temps ne peuvent donc pas franchir ensemble un plafond que chacun, pris seul, respecterait. Les nouvelles tentatives et les traitements automatiques sont comptés de la même façon. **Limite** : les compteurs sont en mémoire (une seule instance) ; ils sont rechargés depuis le registre au premier appel après un redémarrage.

**Alertes à 50, 80 et 100 % du budget quotidien.** Une alerte par seuil et par jour (table `AiBudgetAlert`, valable après un redémarrage) : journal serveur et e-mail aux administrateurs (comptes administrateurs et `ADMIN_EMAILS`). Sans SMTP, seul le journal serveur reçoit l'alerte.

## Traitement des données d'usage pseudonymisées (à intégrer au registre des traitements du chantier C)
- **Finalité** : maîtrise des coûts, protection contre l'abus, suivi de la rentabilité par offre et par agence.
- **Données** : horodatage, fournisseur, modèle, fonctionnalité, nombre de jetons, coût estimé, code de réponse, durée, identifiant interne de compte (`userId`) et d'agence. **Jamais** le texte envoyé, le texte reçu, une adresse e-mail ou un nom. Un test vérifie l'absence de champs de contenu dans le modèle.
- **Pseudonymisation** : les identifiants sont des identifiants internes opaques ; ils restent des données à caractère personnel au sens du RGPD tant qu'ils sont rattachés à un compte existant.
- **Conservation** : 400 jours, puis suppression automatique quotidienne (`purgeAiCalls`).
- **Suppression de compte** : les lignes sont **anonymisées** (identifiant de compte et d'agence effacés ; le coût global reste comptabilisé). Appliqué à la suppression par l'administrateur ; la suppression en libre-service (chantier C) appellera la même fonction `anonymizeAiCalls`.
- **Accès** : administrateurs uniquement (`requireAdmin`) ; aucune exposition aux utilisateurs ni aux agences.
- **Sous-traitants** : aucun supplémentaire (base de données existante).

## Vérifications faites
- 12 tests automatiques (`scripts/ai-budget.test.mjs`) : tarifs, estimation prudente, appels simultanés, nouvelles tentatives, seuils (y compris franchissement de plusieurs seuils en un bond), plafond d'agence mensuel, absence de contenu dans le registre, câblage.
- Banc local (IA simulée avec des coûts exagérés) : enregistrements créés avec fonctionnalité, modèle, jetons, coût et espace ; alertes 50, 80 et 100 % journalisées et inscrites une seule fois ; appels refusés après 100 % (refus enregistrés `blocked`, sans coût) ; rapport administrateur et export CSV produits ; accès refusé à un non-administrateur.

## Non vérifié (à dire clairement)
- Plafond **par agence** : testé en unitaire uniquement, pas rejoué sur le banc avec une vraie agence.
- Envoi réel de l'e-mail d'alerte (pas de SMTP sur le banc).
- Exactitude des coûts : dépend des tarifs configurés (hypothèses) ; à comparer à une facture réelle.
- Comportement avec plusieurs instances (les compteurs sont locaux à chaque processus).
- Réponses en flux (streaming) : coût estimé faute d'« usage » ; l'application n'en utilise pas à ma connaissance.
