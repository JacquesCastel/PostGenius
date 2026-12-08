# Procédure de retour arrière

1. **Retour rapide, sans toucher au code** : retirer `SITE_V2` (et tout interrupteur `SITE_*`) de l'environnement du serveur, puis relancer l'application. L'ancien site se rétablit : les pages ajoutées répondent 404, les pages partagées reprennent leur contenu historique (changements V2 conditionnés par requête à `siteV2Actif()`).
2. **Retour au code précédent** : `rollback.sh` (restaure l'image et le commit précédents) ; la base n'est pas modifiée par ce chantier, donc aucune restauration de données n'est nécessaire.
3. Les contenus corrigés en base par Jacques (voir `CONTENUS_BASE_CORRECTIONS.md`) ne sont pas annulés par un retour arrière du code : conserver une copie de chaque texte avant modification.
4. Vérifier ensuite : `/` et `/tarifs` en ancienne version, `robots.txt` inchangé.
