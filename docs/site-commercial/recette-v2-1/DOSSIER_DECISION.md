# Dossier de décision V2.1

**Le site n'est pas déclaré prêt à être mis en ligne.** Des écarts réglementaires/de cohérence bloquants subsistent dans les contenus en base (hors du code de la branche) et attendent l'action de Jacques. Aucune autorisation de merge ou de déploiement n'est supposée.

Légende : Validé · Corrigé · Vérifié localement · À vérifier en préproduction · À vérifier en production · Bloquant · Non bloquant · Hors périmètre.

| Sujet | Statut |
|---|---|
| 15 pages révisées (textes V2.1), identité, ordre des univers, pôles, capital éditorial | Corrigé · Vérifié localement · à valider par Jacques (`VALIDATION_JACQUES.md`) |
| Formule unique du contrôle des chiffres, sans promesse d'exhaustivité (`MATRICE_PROMESSES.md`) | Corrigé · Vérifié localement |
| Validation avant publication : distinctions par offre, publication autonome, comptes clients d'agence, assistants MCP | Corrigé · Vérifié localement |
| Scoring (critère Format 10, vidéo 8) | Corrigé · Vérifié localement |
| Note publique datée E4 (C/D, 0,3 vs 2,4 ; 0,1 vs 1,9 ; correction « 33 contre 64 »), texte historique intact | Corrigé · Vérifié localement · À valider (Jacques) |
| Article de correction : lien conditionnel | Vérifié localement · **À vérifier en production** (existence et contenu) |
| Démos Agence (deux clients fictifs, comparaison de voix), mentions fictives | Corrigé · Vérifié localement |
| Captures produit avec données fictives | **Non réalisées** · Non bloquant · prérequis documentés |
| À propos : récit fourni | Corrigé · À valider (Jacques) |
| Promesse de réponse sous 24 h, badge « Le plus choisi », ligne « Interactions LinkedIn » (tarifs V2) | Corrigé · Vérifié localement (reste dans l'ancien site et en base) |
| Sécurité / conformité : écarts (`SECURITE_MATRICE.md`, lignes 1, 2, 5) : fonctions désactivées décrites comme actives, promesse absolue de non-publication, délai de suppression | **Bloquant** · corrections proposées, à appliquer en base par Jacques, validation juridique |
| Contenus en base : légales, Sécurité, FAQ, offres, 3 articles à gravité élevée | **Bloquant** pour Sécurité/légales · Non bloquant pour articles · À vérifier en production |
| Tests automatiques : 716 / 711 réussis / 0 échec / 5 ignorés (base de test absente) | Vérifié localement · 5 à rejouer sur base de test |
| Liens, SEO, responsive, accessibilité, non-indexation de la préproduction | Vérifié localement · **À vérifier en préproduction** (liens vers la base, en-tête `X-Robots-Tag`) |
| Ancien site inchangé sans interrupteur | Vérifié localement (build simulé) · À vérifier en production |
| Coordination Vercéa New Business (Alex) | Documenté (`COORDINATION_NEW_BUSINESS.md`) · Hors périmètre de développement |
| Moteur éditorial, tarifs, quotas, protocole E4, résultats historiques, base de production, 18 articles | Inchangés (non touchés) |

## Décision attendue de Jacques
1. Valider ou ajuster les textes (récit, note E4, pilote Entreprise).
2. Appliquer ou refuser les corrections de `CONTENUS_BASE_CORRECTIONS.md` ; trancher la validation juridique.
3. Autoriser (ou non) une préproduction avec la base, puis éventuellement le merge et le déploiement selon `MISE_EN_PRODUCTION.md`.
