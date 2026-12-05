# Chantier D — Comptes et prérequis de test (LinkedIn, Meta, Stripe)

Objectif : pouvoir tester les intégrations réelles **sans toucher aux comptes de production ni de clients**. Rien n'est créé par ce document ; ce sont des procédures et des prérequis. Le reste du chantier n'en dépend pas.

## LinkedIn
- **Compte** : un profil LinkedIn dédié aux tests (identité réelle exigée par LinkedIn : le vôtre ou celui d'une personne consentante), et une **page entreprise de test** dont ce profil est administrateur.
- **Application** : idéalement une application développeur LinkedIn séparée (identifiants `LINKEDIN_CLIENT_ID/SECRET` de test, URL de redirection du banc ou de la préproduction), pour ne pas modifier l'application de production.
- **Produits à demander** sur cette application : Share on LinkedIn, Sign In with LinkedIn (OpenID), puis, pour les tests de pages et de statistiques, Community Management API (soumise à validation par LinkedIn : délai à prévoir).
- **Scénarios à jouer** : connexion, publication texte / image, programmation puis passage du planificateur, expiration (modifier la date en base de test), déconnexion et suppression des données.

## Meta (Instagram / Facebook)
- **Compte** : une page Facebook de test et un compte Instagram professionnel relié.
- **Application** : application Meta en **mode développement**, avec comptes testeurs ; `FACEBOOK_APP_ID/SECRET/REDIRECT_URI` de test. En mode développement, aucune revue n'est nécessaire pour les testeurs déclarés ; la revue (`pages_manage_posts`, `pages_show_list`, `pages_read_engagement`) n'est requise que pour l'ouverture au public.
- **Rappel** : le lancement LinkedIn n'est pas conditionné à Meta.

## Stripe
- **Compte** : mode test de votre compte Stripe (clés `sk_test_…`, `whsec_…` du point d'accès de test), produits et prix de test créés par `scripts/stripe-setup.mjs` en mode test (à relire avant exécution).
- **Webhook** : Stripe CLI (`stripe listen --forward-to localhost:3100/api/stripe/webhook`) pour recevoir de vrais événements de test.
- **Cartes de test** : paiement réussi, refusé, exigeant une authentification ; horloges de test (Test Clocks) pour simuler le renouvellement et l'échec de paiement sans attendre un mois.
- **Scénarios à jouer** : souscription, changement d'offre (montée / descente), renouvellement, échec puis reprise, résiliation, remboursement, suppression de compte avec abonnement actif.

## Environnement de test
Une préproduction isolée (base Neon jetable par branche, `.env` de test, domaine distinct) évite de mêler données de test et production. Aucun secret de production n'y est copié. À créer par vous (accès serveur et Neon) ; je peux en préparer le script sur demande.
