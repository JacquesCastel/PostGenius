# Préproduction avec la base réelle : mode d'emploi

À exécuter par Jacques sur le serveur. Je n'ai accès ni au serveur ni à la base. Le dispositif d'isolation de `docs/site-commercial/PREVISUALISATION.md` s'applique ; ce document le précise pour une base qui reprend les **contenus réels**. Aucune action sur `/opt/postgenius` (production).

## Principe de sécurité

La préproduction lit une **copie** de la base réelle, jamais la base de production : une branche Neon créée à partir de la production (copie à l'instant T, modifiable sans effet sur la production). Elle ne doit pouvoir ni publier, ni envoyer d'e-mail, ni débiter, ni appeler un fournisseur d'IA.

## Étapes

1. **Branche Neon** : dans la console Neon, créer une branche `preview` (ou recréer l'existante : *Reset from parent*) à partir de la branche de production. Copier sa chaîne de connexion. Si vous aviez déjà une base `preview`, remplacez-la par cette branche et faites tourner son mot de passe.
2. **`/opt/postgenius-preview/.env.preview`** (voir PREVISUALISATION.md, étape 4) : `DATABASE_URL` = la branche `preview` ; `APP_URL=https://preview.vercea.app` ; `AUTH_SECRET`, `TOKEN_ENCRYPTION_KEY`, `CRON_SECRET` **différents** de la production ; `DISABLE_LOCAL_SCHEDULER=1` ; **retirer** `LINKEDIN_*`, `SMTP_*`, `VAPID_*`, `UMAMI_*`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, Stripe. `chmod 600`.
   Vérification avant démarrage : `grep -c "$(grep ^DATABASE_URL /opt/postgenius/.env | cut -d@ -f2 | cut -d/ -f1)" /opt/postgenius-preview/.env.preview` doit afficher `0` (l'hôte de la production n'apparaît pas dans le fichier de préproduction ; adaptez si les deux branches partagent l'hôte Neon, en comparant alors le nom de la branche/endpoint).
3. **Mise à jour du code** :
   ```bash
   cd /opt/postgenius-preview && git pull && SITE_PREVIEW=1 bash -c 'npm ci && npx prisma generate && npx next build' && docker compose -f docker-compose.preview.yml up -d --build
   ```
   Pas de `prisma db push` ni de migration : la branche a déjà le schéma de la production, et ce chantier n'en modifie aucun.
4. **Caddy** : bloc `Caddyfile.preview.exemple` (basic auth, `X-Robots-Tag: noindex, nofollow, noarchive`).
5. **Recette automatique** (lecture seule, uniquement des GET), depuis n'importe quelle machine qui joint la préproduction :
   ```bash
   PREVIEW_USER=<utilisateur> PREVIEW_PASS=<mot de passe> node scripts/recette-preprod.mjs https://preview.vercea.app recette-preprod
   ```
   Le rapport `recette-preprod/RAPPORT.md` couvre : indexation (X-Robots-Tag, meta, robots.txt), présence et statut du lien vers l'article de correction, et, pour Sécurité, CGU, confidentialité, mentions légales, Tarifs, Contact, À propos, E4 et chaque article du blog, les promesses devenues inexactes (ancien nom, publication absolue, 30 jours, notation de contacts, réponses aux commentaires, interactions LinkedIn, « Le plus choisi », 24 h).
6. **Relecture à l'œil** (10 minutes) : les 15 pages en bureau et mobile ; la FAQ de l'accueil et de Tarifs ; la page Preuves (le lien vers l'article de correction s'affiche) ; la note du 7 décembre sur `/preuves/test-e4`.

## Ce que l'on peut vérifier ici, et ce qui reste hors de portée

| Point | En préproduction | Reste à faire en production |
|---|---|---|
| Existence et contenu de l'article de correction | oui | non |
| Textes réels de Sécurité et des pages légales (écarts connus, risque accepté le 8 décembre) | oui (constat) | non |
| Liens du blog vers les 18 articles | oui | non |
| Parcours inscription, paiement, publication LinkedIn, e-mails | **non** (volontairement coupés) | oui, au déploiement |
| En-têtes réels de production, indexation autorisée, sitemap | non | oui |

## Remise à zéro

Après la recette : supprimer la branche Neon `preview` (elle contient une copie de données personnelles réelles) ou la remettre à vide, et ne pas la conserver au-delà de la recette. Les captures ou rapports qui montreraient des données d'utilisateurs ne doivent pas quitter votre machine.

## Retour des résultats

Envoyez-moi `recette-preprod/RAPPORT.md` (il ne contient que des textes publics et des statuts). Je mettrai à jour `DOSSIER_DECISION.md` : les lignes « À vérifier en préproduction » passeront en Vérifié ou Bloquant.
