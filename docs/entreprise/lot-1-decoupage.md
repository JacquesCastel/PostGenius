# Offre Entreprise : découpage du premier lot de code

Date : 19 décembre 2026. Statut : **proposition à valider par le gérant**. Elle découle du cahier des charges (`cahier-des-charges-offre-entreprise.md`, exigences E1, E2, E3) et des wireframes (écrans 02 à 05, 09 et 10). Aucun code n'est écrit.

## 1. Ce que le lot contient, et ce qu'il laisse de côté
**Dedans :** E1 (rôles et circuit de validation interne), E2 en double authentification seulement, E3 (journal d'audit).
**Dehors, pour un lot suivant :** SSO et SCIM (E2, sur demande ferme d'un pilote), connaissance partagée avec droits (E4), pages multiples et voix d'organisation (E5), facturation au poste (E7), tableau de bord et statistiques du circuit (E8), coach par organisation. Le contrat et le DPA (E6) se font hors code.

## 2. Point de départ dans le code
- `AgencyMember.role` ne connaît que `owner` et `member` ; les droits sont écrits en dur dans `lib/agencyAccess.js` et `lib/agencyTeam.js` (5 membres maximum).
- La validation par lien privé existe (`ApprovalLink`, `lib/approval.js`), mais pour un client sans compte ; le post garde `clientFeedback` / `clientApprovedAt`.
- `ActivityEvent` est un journal d'exploitation purgé à 13 mois ; `AdminAction` est réservé à votre administration. Aucun des deux ne sert de journal d'audit pour une organisation.
- Aucune double authentification. La session est un jeton avec une version (`lib/accountSecurity.js`, `lib/session.js`).

**Choix à confirmer :** une organisation Entreprise réutilise le modèle `Agency` / `AgencyMember` (une organisation = un « groupe » avec des membres) plutôt qu'un modèle neuf. C'est le plus court, et cela garde les notifications d'équipe. Le prix : un client « géré » d'agence et un membre d'organisation restent deux notions distinctes dans le même code, à bien nommer.

## 3. Changement de schéma : à approuver
Ce lot est le premier qui **demande de modifier le schéma Prisma** (jusqu'ici les travaux évitaient d'y toucher). Les ajouts sont tous **additifs** (nouvelles colonnes optionnelles ou nouvelles tables, rien de supprimé) ; `deploy.sh` détecte le changement de `prisma/schema.prisma`. Vous seul exécutez le déploiement et le passage du schéma sur Neon. Je ne touche pas à Neon.

## 4. Les six tranches, dans l'ordre
Chaque tranche est une PR indépendante, testée par des tests unitaires de fonctions pures (comme `scripts/*.test.mjs`) et fusionnable seule.

| # | Tranche | Contenu | Schéma | Effort |
|---|---|---|---|---|
| 1 | **Journal d'audit (socle)** | Table `AuditEvent` (organisation, auteur, type, objet, date, détail). Fonction unique `audit(...)`. Premiers événements : connexion, ajout et retrait de membre, changement de rôle. Conservation 12 mois minimum. | Nouvelle table | S |
| 2 | **Rôles** | Rôles `admin`, `editor`, `validator`, `reader` sur `AgencyMember.role`, avec une seule table de droits (`lib/orgRoles.js`) remplaçant les contrôles en dur. `owner` reste équivalent à `admin`. Écrans : membres et rôles, types d'utilisateurs (wireframes 02 et 09). | Aucun (colonne texte existante) | M |
| 3 | **Circuit de validation interne** | Statut « à valider », validateurs désignés par organisation, valider ou demander une modification avec commentaire, notification à l'auteur (`AgencyNotification` existant). Règle « aucun post ne part sans validation » : programmer et publier refusent un post non validé. Toute modification d'un post validé le renvoie en validation. Écrans 03 et 10, **version simple : une étape de validation**. | Colonnes sur `Draft` + réglage d'organisation | M |
| 4 | **Journal d'audit (complet) et export** | Événements de post : création, validation, programmation, publication, suppression ; compte LinkedIn connecté ou déconnecté ; export de données. Écran 05, filtre et export CSV. Critère : retrouver « qui a publié ce post et qui l'avait validé ». | Aucun | S à M |
| 5 | **Double authentification** | TOTP (application d'authentification), 8 codes de secours à usage unique, activation par l'utilisateur, exigence imposable par l'administrateur à toute l'organisation, réinitialisation par l'administrateur. Secret chiffré avec le chiffrement déjà utilisé pour les jetons LinkedIn. Écran 04 (volet 2FA seulement). | Colonnes sur `User` | M |
| 6 | **Circuit à plusieurs étapes** | Plusieurs validateurs, étape conditionnelle (relecture juridique), relances et délais, validateur externe par lien privé réutilisant `ApprovalLink`. Seulement si un pilote le demande. | Table d'étapes | M à L |

Ordre : 1 → 2 → 3 pose le cœur et se livre en trois PR. 4 et 5 sont indépendantes et peuvent passer dans n'importe quel ordre après. 6 attend une demande réelle.

## 5. Risques et garde-fous
- **Ne pas couper l'accès aux agences et experts actuels.** Les règles Entreprise ne s'appliquent qu'aux organisations Entreprise ; les droits des agences actuelles restent identiques, avec des tests qui le prouvent.
- **Double authentification :** une erreur enferme les gens dehors. Prévoir les codes de secours, la réinitialisation par l'administrateur et, pour vous, une procédure d'urgence sur le serveur. À tester sur un compte à vous avant d'ouvrir à un pilote.
- **La règle « aucun post ne part sans validation » doit être vérifiée côté serveur**, y compris pour le pilote automatique, l'API et l'assistant (MCP), pas seulement dans l'écran.
- **Moteur et modules gelés :** ce lot ne les touche pas. Le contrôle `node scripts/demo-gel-check.mjs` reste dans chaque PR.
- Rien n'est affiché publiquement avant la fin du lot et votre accord : `/entreprises` reste un programme pilote.

## 6. À trancher avant de commencer
1. Réutiliser `Agency` pour les organisations (recommandé) ou créer un modèle `Organisation` (plus propre, plus long).
2. Les lecteurs et validateurs comptent-ils comme des postes ? Cela décide du plafond de membres, aujourd'hui fixé à 5.
3. Le validateur peut-il être l'auteur du post (organisation de petite taille) ? Recommandé : non par défaut, réglable.
4. Démarrer par la tranche 1 (journal d'audit), la plus petite, qui ouvre la voie au schéma.
