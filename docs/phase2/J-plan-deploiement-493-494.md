# Plan de déploiement des PR #493 et #494

Version visée : `main` au commit `fcf726a`. Contenu : politique de confidentialité (Meta, remove.bg ; Stripe et Umami en français), durcissement de `imageUrl` des brouillons (`lib/imageRef.js`), rattachement des appels IA de l'autopilote à l'utilisateur (`withAiUser`). Pas de changement de schéma, pas de nouvelle variable d'environnement, donc pas de copie Neon.

## A. Avant
- [ ] Choisir un moment sans publication prévue dans les 15 minutes (le script avertit sinon).
- [ ] Vérifier la version en ligne : `cat /opt/postgenius/data/state/version.json` (doit être celle de la phase 2).
- [ ] Noter si la politique de confidentialité a été modifiée dans l'administration : ce texte prime sur celui du code.

## B. Déploiement
- [ ] `cd /opt/postgenius && ./deploy.sh`
- [ ] Le script doit annoncer un schéma inchangé. Sinon, s'arrêter et conserver `.schema-diff.sql`.
- [ ] Le contrôle de fumée doit finir vert (retour arrière automatique en cas d'échec).

## C. Vérifications après déploiement (5 minutes)
1. **Image d'un brouillon, cas valide** : ajouter une image à un brouillon (génération ou médiathèque), rouvrir le brouillon : l'image est conservée.
2. **Image d'un brouillon, cas refusé** : dans la console du navigateur, connecté, remplacer `<ID_BROUILLON>` :
   ```js
   fetch("/api/drafts/<ID_BROUILLON>", {method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({imageUrl:"https://exemple.com/a.png"})}).then(r=>r.status)
   ```
   Attendu : `400`.
3. **Suppression d'image** : retirer l'image d'un brouillon dans l'application, sans erreur (la valeur vide reste acceptée).
4. **Politique de confidentialité** : `/confidentialite` et `/privacy-policy` citent Meta et remove.bg ; la version française cite aussi Stripe et Umami. Sinon, le texte de l'administration prime : le mettre à jour dans l'administration.
5. **Attribution de l'autopilote** : pas de test immédiat, voir D.

## D. Surveillance
- Au prochain passage du copilote, les appels « /job/copilote-automatique » du tableau de suivi de la consommation portent un utilisateur. Sinon, conserver un exemple d'appel.
- Aucun brouillon valide ne doit être refusé : `docker compose logs app | grep "Image invalide"` les premiers jours. Une erreur sur un cas légitime signale un format d'image non prévu.

## E. Retour arrière
- Automatique si le contrôle de fumée échoue ; manuel : `./rollback.sh` (une minute).
- Aucun schéma à rétablir. Après un retour arrière manuel, annuler les fusions sur GitHub (« Revert ») avant de redéployer.

## F. Ce que ce déploiement ne change pas
- Les brouillons existants dont `imageUrl` contiendrait une valeur étrangère ne sont pas modifiés.
- Les trois fonctions LinkedIn restent désactivées ; le plafond par agence reste inactif tant que `AGENCY_AI_MONTHLY_BUDGET_EUR` n'est pas défini.
- Smart City Mag reste en 401 tant que la page n'est pas reconnectée par un administrateur LinkedIn.
