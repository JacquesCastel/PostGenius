# Intégration Stripe — Vercéa

Paiement par **abonnement** via **Stripe Checkout** (page hébergée) + **portail client** (gestion/annulation/factures). L'essai 14 jours reste **sans carte** ; le paiement n'est demandé qu'au moment de s'abonner.

## 1. Variables d'environnement (`.env`)

```bash
# Clés API Stripe (TEST d'abord : sk_test_..., puis LIVE : sk_live_...)
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

# URL publique de l'app (pour les redirections Checkout/portail)
APP_URL=https://vercea.app

# Price IDs (générés par scripts/stripe-setup.mjs)
STRIPE_PRICE_ESSENTIEL_MONTH=price_xxx
STRIPE_PRICE_ESSENTIEL_YEAR=price_xxx
STRIPE_PRICE_PRO_MONTH=price_xxx
STRIPE_PRICE_PRO_YEAR=price_xxx
STRIPE_PRICE_AGENCE_MONTH=price_xxx
STRIPE_PRICE_AGENCE_YEAR=price_xxx
```

> Tant que `STRIPE_SECRET_KEY` est absente, l'app fonctionne normalement mais les boutons d'abonnement renvoient « paiement non configuré ». Aucune clé n'est requise au build.

## 2. Installation et schéma

```bash
npm install                       # installe le paquet stripe
npx prisma db push                # ajoute les champs Stripe au modèle User
```

## 3. Créer les produits et les prix

Dans le dashboard Stripe, passe en **mode Test**, récupère ta clé secrète de test dans `.env`, puis :

```bash
node --env-file=.env scripts/stripe-setup.mjs
```

Le script crée 3 produits (Essentiel/Pro/Agence) × 2 prix (mensuel/annuel : annuel = 10 mois, 2 offerts) et imprime les 6 lignes `STRIPE_PRICE_*` à coller dans `.env`.

## 4. Webhook

Crée un endpoint dans Stripe → Developers → Webhooks :

- URL : `https://vercea.app/api/stripe/webhook`
- Événements : `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
- Copie le **Signing secret** (`whsec_...`) dans `STRIPE_WEBHOOK_SECRET`.

**Test en local** (sans déployer) :

```bash
stripe login
stripe listen --forward-to localhost:3000/api/stripe/webhook
# colle le whsec_... affiché dans .env, puis relance `npm run dev`
```

## 5. Tester le flux

1. Connecte-toi à l'app → onglet **Abonnement**.
2. Choisis Mensuel/Annuel puis **S'abonner** → page Stripe Checkout.
3. Carte de test : `4242 4242 4242 4242`, date future, CVC quelconque.
4. Retour sur `/app?billing=success` → le webhook met à jour `plan` + `subscriptionStatus`.
5. **Gérer mon abonnement** ouvre le portail (changer d'offre, annuler, factures).

## 6. Passage en LIVE

1. Bascule le dashboard Stripe en **mode Live**, mets les clés `sk_live_...` / `whsec_...` (endpoint live) dans le `.env` de prod.
2. Relance `node --env-file=.env scripts/stripe-setup.mjs` (en live) et remplace les `STRIPE_PRICE_*`.
3. Recrée le webhook en mode live avec l'URL de prod.
4. **Avant le premier encaissement** (liste du 26 novembre 2026) :
   - Compte Stripe activé : identité de l'éditeur, IBAN, numéro de TVA ; nom commercial « Vercéa » et libellé sur les relevés bancaires.
   - Les produits créés par `stripe-setup.mjs` s'appellent « Vercéa Essentiel / Pro / Agence » (ils apparaissent sur la page de paiement et les factures). Ne pas réutiliser les produits de test.
   - Portail client configuré (résiliation, factures, moyens de paiement).
   - **Fait le 27 novembre 2026** — relances des paiements échoués (Facturation, « Gérer les échecs de paiement ») : Smart Retries, **8 tentatives sur 1 semaine** ; première tentative de renouvellement qui échoue : « laisser l'abonnement en retard de paiement » ; échec de toutes les tentatives : « annuler l'abonnement » ; facture : « laisser en retard de paiement ». Les CGU promettent 7 jours d'accès pendant la régularisation ; le produit garde l'accès tant que Stripe indique « en retard de paiement » (`past_due`) et n'applique aucun délai lui-même : ce réglage Stripe EST le délai. Un changement de ce calendrier change la promesse des CGU.
   - CGU relues : renouvellement automatique, TVA, rétractation, remboursement (administration → pages légales).
   - Un achat réel de bout en bout avec une carte de l'équipe : abonnement, facture reçue, résiliation, remboursement.

## Blocage à la fin de l'essai

- Tant que l'essai court **ou** qu'un abonnement est vivant (`active`/`trialing`/`past_due`), l'accès est complet.
- À la fin de l'essai **sans** abonnement actif, l'app affiche un **écran de blocage (paywall)** avec les offres : l'utilisateur ne peut que s'abonner ou se déconnecter. Ses données sont conservées.
- Côté serveur, `checkAccess()` protège les routes coûteuses (`/api/generate`, `/api/drafts`, `/api/image/generate`) → impossible de contourner par l'API.
- **Tolérance `past_due`** : en cas d'échec de paiement, l'accès est maintenu avec un bandeau d'alerte (« Régulariser ») le temps que Stripe relance le prélèvement.
- Un **bandeau** prévient aussi quand il reste ≤ 5 jours d'essai.
- **Les admins** (rôle `admin` ou `ADMIN_EMAILS`) ne sont jamais bloqués. Les comptes historiques sans `trialEndsAt` non plus (pas de coupure rétroactive).

## Notes / pistes d'évolution

- Il n'y a pas d'offre gratuite : le compte est en lecture/abonnement requis après l'essai.
- TVA : les montants sont en HT. Activer **Stripe Tax** si besoin de gérer la TVA automatiquement.

## Offre Entreprise (non publique)

L'offre Entreprise n'est pas vendue en ligne : l'administration l'attribue (menu « Pilote Entreprise… »), puis le client la souscrit depuis « Abonnement ».

**Prix à créer dans Stripe** (abonnements récurrents, en euros), puis à renseigner dans `.env` sur le serveur :

| Prix | Variable |
|---|---|
| Forfait, 149 € par mois | `STRIPE_PRICE_ENTREPRISE_MONTH` |
| Forfait, 1 341 € par an (9 mois sur 12) | `STRIPE_PRICE_ENTREPRISE_YEAR` |
| Auteur en plus, 49 € par mois | `STRIPE_PRICE_ENTREPRISE_AUTEUR_MONTH` |
| Auteur en plus, 441 € par an | `STRIPE_PRICE_ENTREPRISE_AUTEUR_YEAR` |
| Validateur ou lecteur en plus, 15 € par mois | `STRIPE_PRICE_ENTREPRISE_VALIDATEUR_MONTH` |
| Validateur ou lecteur en plus, 135 € par an | `STRIPE_PRICE_ENTREPRISE_VALIDATEUR_YEAR` |

Les quatre prix d'extension sont obligatoires : tant qu'un seul manque, l'organisation reste limitée à 3 utilisateurs.

**Fonctionnement.** L'abonnement a une ligne pour le forfait et, au besoin, une ligne par type de place en plus. Les 3 places incluses couvrent d'abord les auteurs (propriétaire, administrateur, éditeur). Quand quelqu'un est ajouté, retiré ou change de rôle, les quantités sont recalculées et Stripe facture ou crédite au prorata. Une erreur Stripe ne bloque jamais l'action : elle est journalisée et rejouée toutes les heures. Au-delà de 25 utilisateurs, ou pour changer d'offre ou d'intervalle, le client doit nous écrire.

**Ouvrir l'achat en ligne.** Tant que `ENTREPRISE_EN_VENTE=1` n'est pas dans `.env` sur le serveur, l'offre reste invisible : seule l'administration peut l'attribuer. Avec `ENTREPRISE_EN_VENTE=1` (puis `./deploy.sh`) : un encart « Entreprise » apparaît sous les trois cartes de `/tarifs`, l'inscription accepte `?plan=entreprise` (14 jours d'essai, puis « Souscrire l'offre Entreprise » dans Abonnement) et le paiement la reconnaît. Pour refermer : retirer la variable et relancer. Ne l'ouvrir qu'après les six prix Stripe et un essai de paiement avec une carte de test.
