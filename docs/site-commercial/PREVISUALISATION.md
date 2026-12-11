# Prévisualisation de la refonte du site commercial

> **Préversion démantelée (11 décembre 2026).** L'instance `preview.vercea.app` n'est plus en service. Nettoyage prévu côté serveur : `docker compose -f docker-compose.preview.yml down --rmi local --volumes`, suppression du bloc Caddy `preview.vercea.app` (puis rechargement), `shred -u /opt/postgenius-preview/.env.preview`, suppression du dossier `/opt/postgenius-preview`, de la branche Neon `preview` et de l'enregistrement DNS A. Le reste du document décrit la mise en place d'origine et reste utile seulement pour recréer une préversion.

Branche : `feature/vercea-commercial-website-v2`. Rien de ce document ne s'applique à la production. Aucun déploiement de la branche en production.

## Principe d'isolation (trois verrous indépendants)

1. **Code** : sans `SITE_PREVIEW=1` ni `SITE_V2=1`, le rendu public est strictement celui d'avant la refonte (nouvelles pages en 404, accueil et navigation d'avant). Si la branche était fusionnée par erreur, rien ne changerait tant que `SITE_V2` n'est pas posée. `SITE_V2=1` est le geste unique de mise en production, soumis à autorisation explicite.
2. **Instance** : la prévisualisation tourne dans un dossier, un projet Docker, un fichier d'environnement et une base séparés de la production.
3. **Accès** : mot de passe (basic auth) dans Caddy, plus `X-Robots-Tag: noindex`, plus, côté application, `robots.txt` en `Disallow: /`, balise `robots` en `noindex` (lue au build : construire avec `SITE_PREVIEW=1`), plan du site vide.

## Mise en place (à faire par vous, une fois)

1. **DNS** : enregistrement A `preview.vercea.app` vers le serveur.
2. **Base** : créer une **branche Neon** dédiée (`preview`) à partir de la base de production, ou une base vide. Ne jamais mettre la `DATABASE_URL` de production dans `.env.preview`.
3. **Dossier** :
   ```bash
   git clone --branch feature/vercea-commercial-website-v2 https://github.com/JacquesCastel/PostGenius.git /opt/postgenius-preview
   cd /opt/postgenius-preview
   ```
4. **Fichier d'environnement** `/opt/postgenius-preview/.env.preview` : copier `.env` de production, puis :
   - remplacer `DATABASE_URL` (branche Neon `preview`, jamais la base de production), `APP_URL=https://preview.vercea.app`, `AUTH_SECRET`, `TOKEN_ENCRYPTION_KEY` (valeur différente : les jetons LinkedIn copiés deviennent illisibles) et `CRON_SECRET` ;
   - **sécurité** : poser `DISABLE_LOCAL_SCHEDULER=1` (sinon des posts programmés copiés de la production pourraient être publiés) ;
   - **retirer** `LINKEDIN_*`, `SMTP_*`, `VAPID_*`, `UMAMI_*`, les clés d'IA (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`) et Stripe : aucun effet de bord (publication, e-mails, notifications, statistiques, coûts d'IA) ;
   - ne pas poser `SITE_PREVIEW` dans ce fichier (le fichier compose le fixe) ; `chmod 600 .env.preview` et vérifier `git check-ignore .env.preview`.
5. **Construction** (comme en production, le build se fait sur l'hôte, voir `Dockerfile`) : `SITE_PREVIEW=1 bash -c 'npm ci && npx prisma generate && npx next build'`.
6. **Démarrage** : `docker compose -f docker-compose.preview.yml up -d --build`.
7. **Caddy** : ajouter le bloc de `Caddyfile.preview.exemple` au Caddyfile du serveur (avec le hachage du mot de passe), valider puis recharger comme indiqué en tête de `Caddyfile`.

> **Attention (corrigé le 9 décembre 2026)** : le service de ce fichier s'appelle `preview`, pas `app`. Sous le nom `app`, il répondait aussi sur le réseau de la production au nom que le Caddyfile de production utilise : des requêtes réelles pouvaient arriver sur la préproduction. Les commandes `docker compose -f docker-compose.preview.yml logs` se font avec `preview`.

## Mise à jour de la prévisualisation

```bash
cd /opt/postgenius-preview && git pull && SITE_PREVIEW=1 bash -c 'npx next build' && docker compose -f docker-compose.preview.yml up -d --build
```

## Mise en production (plus tard, sur autorisation explicite uniquement)

Fusion de la branche dans `main` après validation globale, déploiement habituel, puis `SITE_V2=1` dans le `.env` de production. Retour arrière : retirer `SITE_V2` et redémarrer l'application.
