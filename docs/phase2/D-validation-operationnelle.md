# Chantier D — Rapport de validation opérationnelle

Date : 2026-12-05. Tout a été exécuté sur un **banc local** (Postgres jetable, LinkedIn et Stripe simulés). Rien n'a touché la production, aucun autre service du serveur Wharf.

## 1. Livrables et résultats
| Élément | Fichier | Résultat |
|---|---|---|
| Relevé de production (lecture seule, sans secret) | `scripts/prod-survey.sh` | Testé avec un `.env` factice contenant de faux secrets : aucun n'apparaît dans la sortie ; seules les valeurs d'une liste blanche non secrète s'affichent (drapeaux, plafonds, périmètres) ; requêtes SQL = `SELECT` agrégés uniquement. **À lancer par vous sur le serveur** (voir §2). |
| Intégration continue | `.github/workflows/ci.yml` | Tests, gel du moteur de démonstration, build, sans secret ni déploiement. **Non exécuté sur GitHub** (il le sera à la première poussée/PR) ; les mêmes commandes passent en local. |
| Parcours de bout en bout (navigateur) | `scripts/e2e-smoke.mjs` | 16/16. Pages publiques, démonstration sans appel IA, génération anonyme 401, connexion, ouverture de l'application, export, déconnexion, compte non confirmé (écran + écriture refusée). **A trouvé une anomalie de mon chantier A (corrigée)** : la réponse de connexion n'indiquait pas `emailUnverified`, donc un compte non confirmé voyait l'application jusqu'au rechargement (les écritures restaient bloquées). Test de non-régression ajouté. |
| Cas de défaillance | `scripts/failure-cases-bench.mjs` | 30/30, voir §3. |
| Test de restauration | `scripts/backup-restore-check.sh` | Fichiers : sauvegarde par `backup-data.sh` puis restauration, empreintes identiques. Base : copie logique puis restauration dans une base temporaire, **64 tables, nombre de lignes identique**. |

## 2. Utiliser le relevé de production
```bash
cd /opt/postgenius && ./scripts/prod-survey.sh > /tmp/releve-prod.txt   # --no-db pour ne pas interroger la base
```
Il liste : version déployée, conteneurs, réglages du `.env` (nom + « défini/vide » ; valeur seulement pour les réglages non secrets), réglages attendus absents ou vides (`CRON_SECRET`, `STRIPE_SECRET_KEY`, `SMTP_HOST`, `AGENCY_AI_MONTHLY_BUDGET_EUR`…), état des sauvegardes, comptages (comptes par offre, abonnements par statut, brouillons par statut, réglages d'exploitation, présence des tables de la phase 2). Il répondra notamment aux deux questions ouvertes : **la clé Stripe est-elle bien présente** (sinon `checkAccess` laisse passer tout le monde) et **quels drapeaux éditoriaux sont actifs**.

## 3. Cas de défaillance vérifiés (banc)
| Cas | Comportement observé |
|---|---|
| Publication réussie | statut « publié », identifiant LinkedIn enregistré |
| LinkedIn en panne (500) | statut « erreur », message lisible conservé, compte rendu du passage correct |
| Session LinkedIn expirée (401) | statut « erreur » « reconnectez le compte » |
| Contenu en doublon (422) | statut « erreur », message dédié |
| Après une erreur | pas de republication automatique (aucune boucle) |
| Jeton expiré (date dépassée) | erreur « reconnectez votre compte », **aucun appel à LinkedIn** |
| Compte LinkedIn non connecté | erreur explicite |
| Client d'agence, accès de l'agence terminé | le post ne part pas ; l'équipe est prévenue (cloche) |
| Webhook Stripe : signature fausse | 400 |
| Abonnement créé | actif, accès rétabli |
| Renouvellement | fin de période repoussée |
| Même événement rejoué | sans effet de bord |
| Échec de paiement | statut `past_due`, accès conservé (tolérance), événement `invoice.payment_failed` traité |
| Reprise après régularisation | actif |
| Résiliation programmée | drapeau enregistré, accès conservé |
| Abonnement supprimé | accès retiré une fois l'essai terminé |
| Événement inconnu | accepté et ignoré |

**Constats à connaître** (non corrigés, hors périmètre) : une publication en erreur n'est jamais retentée automatiquement (voulu, mais une panne passagère de LinkedIn impose une reprogrammation manuelle) ; en tolérance `past_due` l'accès reste ouvert sans limite de durée côté code (la durée dépend des relances Stripe).

## 4. Ce qui n'est PAS testé en conditions réelles
- Publication réelle LinkedIn et Meta, expiration réelle des jetons (≈ 60 jours), renouvellement de jeton Meta.
- Paiement, renouvellement, échec et changement d'offre **chez Stripe** (seuls les événements signés ont été rejoués ; la récupération d'abonnement par l'API Stripe n'a pas été simulée).
- Envoi d'e-mails (SMTP absent du banc) : confirmation d'adresse, alertes de budget IA.
- Appels IA réels (fournisseurs simulés) et leur coût réel : les estimations restent à recaler sur la facturation.
- Restauration d'une **branche Neon** et de la sauvegarde distante (Storage Box) : seule la mécanique de copie/restauration a été prouvée sur un Postgres local.
- Plusieurs instances (compteurs de limitation en mémoire).

## 5. Migrations et retour arrière — proposition (rien appliqué)
**Situation** : pas de dossier de migrations ; `deploy.sh` applique `prisma db push` après un contrôle du diff de schéma (`.schema-diff.sql`), une copie Neon préalable si le schéma change, et un retour arrière automatique du code si le contrôle de fumée échoue. Le **retour arrière du code ne défait pas le schéma** : une colonne ajoutée reste (inoffensif), une colonne supprimée ou renommée serait perdue.
**Proposition** (à valider) :
1. Règle « étendre puis contracter » : un déploiement n'ajoute que des colonnes nullables ou avec valeur par défaut et de nouvelles tables (c'est le cas de toute la phase 2) ; les suppressions et renommages se font dans un déploiement ultérieur, après disparition de tout code qui les lit.
2. Passer à `prisma migrate` : baseline de l'état actuel (`prisma migrate diff` + `migrate resolve --applied`), puis une migration versionnée par changement ; `migrate deploy` remplace `db push` dans `deploy.sh`.
3. Répéter chaque migration sur une **branche Neon jetable** créée depuis la production, avant de la jouer en production.
4. Conserver le garde-fou actuel (`ALLOW_DATA_LOSS`) et la copie Neon systématique.
5. Documenter pour chaque migration sa marche arrière (script SQL inverse) quand elle existe, sinon « restauration de la branche Neon ».
Effort : moyen ; risque principal : la baseline (à faire sur une branche jetable d'abord).

## 6. Prérequis avant un déploiement de la phase 2
Schéma : `db push` ajoutera les tables `AiCall`, `AiBudgetAlert`, `EmailVerificationToken` et des colonnes nullables/avec défaut (aucune donnée touchée). SMTP configuré (confirmation d'adresse). `CRON_SECRET` : vérifier qu'aucun cron externe n'appelle `/api/cron/publish-due` sans secret. `AGENCY_AI_MONTHLY_BUDGET_EUR` à décider avant l'ouverture commerciale. Comptes de test : `D-comptes-de-test.md`.
