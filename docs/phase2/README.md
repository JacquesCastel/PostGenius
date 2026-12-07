# Vercéa — Phase 2 : sécurisation et préparation produit-marché

Branche `claude/funny-goodall-f2dvgs`, **rien n'est déployé ni modifié en production**, aucun tarif, positionnement ni offre modifié, aucun nouveau module, aucun autre service du serveur touché. Un commit par chantier ; décisions dans [`journal-decisions.md`](journal-decisions.md).

| Livrable demandé | Document |
|---|---|
| Backlog de sécurité mis à jour | [A-backlog-securite.md](A-backlog-securite.md) |
| Rapport d'isolation interclients | [B-rapport-isolation.md](B-rapport-isolation.md) |
| Rapport de conformité des intégrations | [C-rapport-conformite-integrations.md](C-rapport-conformite-integrations.md) |
| Registre des traitements (projet) | [C-registre-traitements.md](C-registre-traitements.md) |
| Rapport de validation opérationnelle | [D-validation-operationnelle.md](D-validation-operationnelle.md) |
| Comptes et prérequis de test | [D-comptes-de-test.md](D-comptes-de-test.md) |
| Instrumentation économique | [E-instrumentation-economique.md](E-instrumentation-economique.md) |
| Tableau de suivi des consommations | [E-tableau-suivi-consommation.md](E-tableau-suivi-consommation.md) |
| Documentation des moteurs éditoriaux et évaluation des capacités | [F-intelligence-editoriale/](F-intelligence-editoriale/) |
| Préparation du pilote | [G-preparation-pilote.md](G-preparation-pilote.md) |
| Matrice de préparation et critères Go / No-Go | [H-matrice-pilote-et-go-no-go.md](H-matrice-pilote-et-go-no-go.md) |

Commandes de vérification : `node --test scripts/*.test.mjs` (652 tests), `node scripts/demo-gel-check.mjs` (gel du moteur de démonstration), banc : `scripts/isolation-bench.mjs`, `scripts/failure-cases-bench.mjs`, `scripts/e2e-smoke.mjs`, `scripts/backup-restore-check.sh`.
