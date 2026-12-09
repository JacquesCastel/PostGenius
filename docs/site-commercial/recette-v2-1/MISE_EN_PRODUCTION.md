# Procédure de mise en production (à n'exécuter qu'après autorisation expresse de Jacques)

**Rien de ceci n'a été fait.** Aucun merge, aucun déploiement.

## Préalables (bloquants)
1. Sécurité et pages légales : Jacques a décidé le 8 décembre 2026 de laisser les textes en base en l'état (lignes 1, 2 et 5 de `SECURITE_MATRICE.md`, risque accepté). Les corrections de `CONTENUS_BASE_CORRECTIONS.md` restent disponibles si cette décision change.
2. Validation de Jacques sur `VALIDATION_JACQUES.md` (récit À propos, note E4, absence de promesse de 24 h, pilote Entreprise sans conditions financières).
3. Vérification en préproduction : lien et contenu de l'article de correction, FAQ, rendu des 15 pages avec la base réelle.
4. Sauvegarde de la base avant bascule (`backup-data.sh`).

## Étapes
1. Fusion de la branche dans `main` (sur autorisation).
2. Sur le serveur (`/opt/postgenius`) : `git pull`, posez `SITE_V2=1` dans l'environnement, `docker compose up -d --build` (ou la procédure de déploiement habituelle).
3. Ne pas poser `SITE_PREVIEW` en production (il ajoute noindex).
4. Contrôles : les 15 pages répondent 200, `/robots.txt` autorise l'indexation, `/sitemap.xml` liste les pages, aucune page ne porte noindex, parcours inscription et paiement intacts.
5. Soumettre le sitemap mis à jour dans la Search Console ; surveiller les erreurs 404 sur les anciennes URL (aucune URL n'est supprimée).
