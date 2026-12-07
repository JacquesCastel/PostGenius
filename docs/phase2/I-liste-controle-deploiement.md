# Liste de contrôle de déploiement de la phase 2

À exécuter par vous, sur le serveur `/opt/postgenius`, en cochant dans l'ordre. `main` contient la phase 2 (PR #491) et le correctif des statistiques de page (PR #492). **Rien n'est déployé tant que vous n'avez pas lancé `./deploy.sh`.** Les contrôles de `deploy.sh` existants (publications proches, copie Neon avant changement de schéma, refus d'un schéma destructif, contrôle de fumée, retour automatique) restent en place et ne sont pas répétés ici.

## A. Avant (sans rien modifier)
- [ ] **Relevé de production** : `git pull` n'est pas nécessaire, lancez le script depuis une copie à jour (`git fetch && git show origin/main:scripts/prod-survey.sh > /tmp/prod-survey.sh && chmod +x /tmp/prod-survey.sh && APP_DIR=/opt/postgenius /tmp/prod-survey.sh > /tmp/releve-prod.txt`). Il n'affiche aucun secret ; relisez-le avant de me l'envoyer.
- [ ] **Clé Stripe présente** (`STRIPE_SECRET_KEY` défini dans le relevé). Sinon l'accès n'est jamais bloqué, même après un essai terminé.
- [ ] **SMTP défini** (`SMTP_HOST`) et testé : un envoi réel (mot de passe oublié sur un compte à vous). Sans lui, les nouveaux inscrits ne reçoivent pas leur lien de confirmation et restent en lecture seule.
- [ ] **`CRON_SECRET`** : le relevé le dit défini ou non. Le planificateur interne de l'application n'est pas concerné. Si un **cron externe** (UptimeRobot, crontab, Vercel) appelle `/api/cron/publish-due`, lui donner l'en-tête `Authorization: Bearer <CRON_SECRET>` **avant** de déployer, sinon cet appel sera refusé (401). Sans cron externe : aucune action.
- [ ] **Drapeaux éditoriaux** (`EDITORIAL_ENGINE`, `EDITORIAL_ADVISOR`, `PERFORMANCE_INSIGHTS`) : notez leur valeur actuelle dans le relevé. La phase 2 n'y touche pas ; c'est le seul moyen de documenter l'état de production.
- [ ] **Sauvegardes récentes** : date de la dernière archive de `data/` et état de la copie hors serveur (relevé, section « Sauvegardes »). Neon : copie automatique faite par `deploy.sh` si `NEON_API_KEY` et `NEON_PROJECT_ID` sont définis ; sinon le seul filet est la sauvegarde Neon.
- [ ] **Compte de contrôle** (`SMOKE_EMAIL` / `SMOKE_PASSWORD`) : s'il existe, il doit être un compte **existant et normal** (les comptes existants ne sont pas soumis à la confirmation d'e-mail).
- [ ] **Moment calme** : pas de publication programmée dans les 15 minutes (`deploy.sh` vous le dira).

## B. Réglages à décider (facultatifs au déploiement, obligatoires avant l'ouverture commerciale)
| Réglage | Valeur par défaut livrée | À décider |
|---|---|---|
| `AI_DAILY_BUDGET_EUR` | 20 (€/jour, 0 = désactivé) | Garder 20 pour le pilote |
| `GEN_LIMIT_PER_MIN` / `GEN_LIMIT_PER_DAY` | 10 / 100 par espace | Garder pour le pilote |
| `CHAT_DAILY_LIMIT` | 300 messages/jour (assistant public) | Garder |
| `AGENCY_AI_MONTHLY_BUDGET_EUR` | non défini = plafond d'agence inactif (avertissement au démarrage en production) | **À fixer avant toute ouverture commerciale** |
| `COMPLIANCE_FEATURES` | non défini | **Ne rien mettre** : les 3 fonctions LinkedIn à risque restent désactivées |
| `PILOT_PSEUDO_SALT` | `AUTH_SECRET` utilisé à défaut | Optionnel : un sel dédié |
Ajouter ces lignes au `.env` si vous voulez les fixer ; aucune n'est requise pour que le déploiement fonctionne.

## C. Déploiement
- [ ] `cd /opt/postgenius && ./deploy.sh`
- [ ] **Étape 3** : la copie Neon est créée car le schéma change (nouvelles tables `AiCall`, `AiBudgetAlert`, `EmailVerificationToken` ; colonnes facultatives `User.emailVerificationRequired`, `emailVerifiedAt`, `sessionVersion`, `Agency.aiMonthlyBudgetEur`). Notez le nom de la copie affichée. Aucun changement destructif n'est attendu : si le script annonce un schéma destructif, **arrêtez-vous** et envoyez-moi `.schema-diff.sql`.
- [ ] **Étape 7** : le contrôle de fumée doit finir vert. En cas d'échec, le retour automatique remet l'ancienne version (le schéma reste : les ajouts sont inoffensifs pour l'ancienne version).
- [ ] Journaux au démarrage : `docker compose logs app | grep -iE "CRON_SECRET|AGENCY_AI|budget"`. Attendus si non définis : un avertissement `CRON_SECRET` (si absent) et un avertissement `AGENCY_AI_MONTHLY_BUDGET_EUR`. Ce sont des avertissements, pas des erreurs.

## D. Vérifications après déploiement (10 minutes, à la main)
| # | Vérification | Résultat attendu |
|---|---|---|
| 1 | Se connecter avec votre compte | Application ouverte normalement |
| 2 | Générer un post | Fonctionne (vous êtes connecté, limite 10/min non atteinte) |
| 3 | Navigation privée : `POST /api/generate` sans compte (`curl -s -o /dev/null -w "%{http_code}" -X POST https://vercea.app/api/generate -H "Content-Type: application/json" -d '{}'`) | **401** |
| 4 | Navigation privée : créer un compte test avec une adresse à vous | Écran « Confirmez votre adresse e-mail », e-mail reçu, après clic : écriture possible et essai de 14 jours complets |
| 5 | Mot de passe oublié sur ce compte, puis réutiliser l'ancienne session dans un autre navigateur | L'ancienne session est refusée |
| 6 | Connexions → « Mes données » : exporter | Fichier JSON, sans mot de passe ni jeton |
| 7 | Écran Leads / suggestion de réponse à un commentaire | Message « Fonction désactivée » (attendu) |
| 8 | Statistiques de la page de **Smart City Mag** (correctif #492) | Message « Reconnectez la page… » au lieu du 401 brut. **La page doit toujours être reconnectée** par un administrateur LinkedIn de cette page |
| 9 | Administration : `GET /api/admin/ai-costs` | Réponse JSON, dépenses du jour visibles après la vérification 2 |
| 10 | Administration : `GET /api/admin/compliance` | Les 3 fonctions « enabled: false » |
| 11 | Supprimer le compte test (Connexions → Supprimer mon compte) | Compte supprimé, session fermée |
| 12 | Une publication programmée réelle passe à l'heure | Statut « publié » |
Si le cron externe existait : vérifier qu'il reçoit 200 et non 401.

## E. Surveillance les premiers jours
- [ ] Dépense IA du jour et alertes 50/80/100 % (e-mails aux administrateurs) ; au-delà de 100 %, plus aucun appel IA jusqu'au lendemain.
- [ ] Erreurs 401/429 inhabituelles dans `docker compose logs app`.
- [ ] Posts en statut « erreur » (jeton expiré : reconnexion nécessaire).
- [ ] Inscrits qui ne reçoivent pas l'e-mail de confirmation (le premier signe d'un SMTP mal réglé).

## F. Retour arrière
- Automatique si le contrôle de fumée échoue ; manuel : `./rollback.sh` (version précédente dans `.prev/`, une minute).
- Le schéma n'est **pas** rétabli : les ajouts restent et l'ancienne version fonctionne avec. Sauvegarde Neon disponible en cas de besoin extrême.
- Après un retour arrière, annulez la fusion sur GitHub (« Revert ») avant de redéployer, sinon le prochain `./deploy.sh` remettra la version retirée.
- Désactivations rapides sans redéployer : le coupe-circuit IA `aiOff` (Administration) ; `AI_DAILY_BUDGET_EUR=0` ne coupe rien (il désactive le plafond) — pour couper l'IA, utilisez `aiOff`. Fermer les inscriptions : interrupteur `signupsClosed`.

## G. Ce que ce déploiement ne fait PAS
Il ne lance pas le pilote (critères Go/No-Go : `H-matrice-pilote-et-go-no-go.md`), n'active aucune fonction LinkedIn à risque, ne fixe pas le plafond d'agence, ne touche ni aux tarifs ni aux offres.
