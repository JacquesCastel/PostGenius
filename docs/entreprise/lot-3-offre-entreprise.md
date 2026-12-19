# Offre Entreprise : lot 3, l'offre elle-même (plan, plafonds, facturation, vente)

Découpage en tranches de code, comme les lots 1 et 2. Les fonctions (rôles, validation, double authentification, journal, tableau de bord) sont livrées ; **il manque l'offre qui les porte**. Décisions du gérant : forfait **149 € par mois** pour **3 utilisateurs** et **5 pages LinkedIn** (`proposition-formule-prix.md`). **Rien de ce document n'est construit.**

## 1. Ce qui existe aujourd'hui (constaté dans le code)
- `lib/plans.js` : trois offres (essentiel, pro, agence), rangées dans `PLAN_IDS` du moins au plus complet ; ce rang sert aux passages à l'offre supérieure (`upgradeTarget`, `gainedFeatures`), aux écrans d'abonnement, aux textes de tarifs (`lib/tarifsTexte.js`, qui dit « Trois offres ») et au contrôle des limites (`lib/gating.js`).
- `lib/stripe.js` : un prix Stripe par offre et par intervalle (variables `STRIPE_PRICE_*`) ; `app/api/stripe/checkout/route.js` ouvre un paiement avec **une seule ligne, quantité 1** ; `lib/billingSync.js` retrouve l'offre à partir du prix de l'abonnement.
- Organisation = agence : `lib/agency.js` crée l'agence d'un compte dont `plan === "agence"` ; plafonds en constantes (`MAX_AGENCY_MEMBERS` = 5, `MAX_AGENCY_CLIENTS` = 25).
- Les pages LinkedIn d'un compte sont dans `LinkedInAccount.orgAccounts` ; aucun plafond n'est appliqué.
- L'administration change l'offre d'un compte (`app/api/admin/users/[id]`, en vérifiant `isPlanId`) et règle des quotas par offre (`app/api/admin/plans`).

## 2. Choix de conception à valider
1. **Une quatrième offre « Entreprise »**, au-dessus de l'Agence dans `PLAN_IDS`, qui inclut tout ce que contient Pro, plus les fonctions d'organisation. Elle ne contient pas les 25 clients gérés de l'Agence : ses « pages » sont les pages LinkedIn.
2. **Utilisateurs** : 3 inclus, de n'importe quel rôle. Au-delà : auteur (propriétaire, administrateur, éditeur) 49 € par mois, validateur ou lecteur 15 € par mois. Règle de décompte la plus favorable au client : les 3 places incluses couvrent les auteurs d'abord.
3. **Pages LinkedIn** : 5 comptées sur toute l'organisation (pages distinctes connectées par ses comptes). Au-delà de 5 : bloqué avec « sur contact » tant que le prix des pages supplémentaires n'est pas décidé.
4. **Pas de vente publique avant les pilotes** : l'offre est d'abord attribuée à la main par l'administration, sans apparaître dans les tarifs publics.
5. **Quotas** : pour commencer, ceux de Pro par compte (aucun changement). Le partage entre les membres est une tranche séparée et facultative.

## 3. Les tranches

### Tranche 1. L'offre « Entreprise » dans le code, masquée
- `lib/plans.js` : `entreprise` (prix 149, utilisateurs inclus 3, pages incluses 5, fonctions de Pro et de l'Agence utiles) ; une liste `PUBLIC_PLAN_IDS` (offres vendues en ligne) distincte de `PLAN_IDS` (toutes), pour que l'offre existe sans apparaître dans `/tarifs`, l'inscription ni le choix d'abonnement.
- `lib/agency.js` : une organisation est créée aussi pour `plan === "entreprise"` ; plafond d'utilisateurs lu dans l'offre (3 + places achetées) au lieu de la constante.
- Passage de l'Agence à l'Entreprise et de Pro à l'Entreprise dans la logique de montée en gamme, sans changer les offres existantes.
- Tests : classement, fonctions incluses, aucune régression sur les trois offres actuelles.
- Critère : un compte passé « entreprise » par l'administration obtient une organisation avec ses fonctions ; les offres existantes se comportent exactement comme avant.

### Tranche 2. Attribution pilote par l'administration
- Dans l'administration : passer une organisation à l'offre Entreprise (accès offert pour une durée, avec date de fin), sans paiement. Journal d'administration de l'opération.
- Fin de période : retour prévu et prévenu (e-mail au propriétaire), jamais de coupure silencieuse.
- Critère : un pilote démarre en cinq minutes, sans Stripe.

### Tranche 3. Plafond de places (utilisateurs)
- Places = utilisateurs + invitations en cours, lues dans l'offre : 3 incluses, plus les places achetées (champ additif `Agency.extraSeats` ou lecture de l'abonnement, à trancher en tranche 5).
- Refus d'invitation au plafond avec message clair et avertissement du propriétaire (mécanisme existant `notifySeatsLimit`).
- Critère : la 4ᵉ personne ne peut pas être invitée sans place supplémentaire.

### Tranche 4. Plafond de pages LinkedIn
- Compte des pages distinctes de l'organisation (somme des `orgAccounts` de ses comptes, sans doublon) ; refus de la 6ᵉ page à la connexion (`app/api/linkedin/callback-org`) avec « sur contact ».
- Affichage « 3 pages sur 5 » dans l'écran de connexion et dans l'organisation.
- Critère : la 6ᵉ page ne se connecte pas ; une page déjà connectée n'est jamais déconnectée par le plafond.

### Tranche 5. Facturation Stripe (offre, places, intervalle)
- Prix Stripe : l'offre (149 €/mois, annuel à 9 mois payés sur 12), l'auteur supplémentaire, le validateur supplémentaire ; variables `STRIPE_PRICE_ENTREPRISE_*` et `STRIPE_PRICE_ENTREPRISE_AUTEUR_*`, `…_VALIDATEUR_*`.
- Paiement avec plusieurs lignes (offre ×1, auteurs supplémentaires ×n, validateurs supplémentaires ×n) ; reconnaissance de l'offre dans `billingSync` malgré les lignes multiples.
- Quantités synchronisées à chaque ajout, retrait ou changement de rôle d'un membre, avec prorata ; jamais de quantité négative ; erreur Stripe n'empêche pas l'action mais est journalisée et rejouée.
- Test avec le simulateur Stripe du dépôt (variables `STRIPE_API_HOST`) ; **aucun essai sur le vrai compte Stripe sans votre accord**.
- Critère : inviter un 4ᵉ auteur augmente l'abonnement du prorata ; le retirer le diminue.

### Tranche 6. Vente en ligne : tarifs, page « Entreprise »
- Page `vercea.app/entreprise` (programme pilote tant que les conditions du cahier des charges ne sont pas réunies : ne promettre aucune fonction absente) et formulaire de contact existant.
- Ajout de l'offre aux tarifs publics, au comparatif, au choix d'abonnement et aux textes (`tarifsTexte`, « Quatre offres »), seulement quand vous le décidez.
- Critère : tout texte public correspond à une fonction livrée (matrice des promesses `docs/site-commercial/MATRICE_PROMESSES.md`).

### Tranche 7 (facultative). Quotas mutualisés — **livrée**
Images IA et minutes de média mutualisées entre les pages d'une organisation Entreprise : réserve commune (part × 5 pages), plafond de 3 parts pour une seule page, via `lib/quotas.js` sans toucher au contrôle gelé `lib/gating.js`. Un réglage propre à un compte l'emporte. Les jauges et alertes restent sur la part de la page.

Texte d'origine :
- Suivi par organisation des images IA et des minutes de média, avec plafond par personne à 3 fois sa part. À lancer si un pilote bute sur les quotas par compte.

## 4. Hors code (à lancer en parallèle)
- Accord de sous-traitance (DPA), registre des traitements validé, dossier de sécurité (cahier des charges E6).
- Contrat type et conditions de l'offre (engagement, résiliation, prix des extensions).
- Paiement par virement, bon de commande, facture avec numéro de TVA intracommunautaire : **à vérifier, non vérifié**.

## 5. Ordre proposé
1, 2, 4, 3 : de quoi démarrer des pilotes avec un plafond de pages et de places, sans Stripe. Puis 5 (facturation) quand le prix des extensions est confirmé, puis 6 (vente en ligne) après au moins deux pilotes. La tranche 7 seulement sur demande.

## 6. Questions pour le gérant
1. ~~Prix des extensions~~ **Décidé (19 décembre 2026) : 49 € par mois par auteur supplémentaire, 15 € par mois par validateur ou lecteur supplémentaire.**
2. ~~Pages au-delà de 5~~ **Décidé (19 décembre 2026) : refusées, « sur contact »** (comportement déjà livré). Pas de page payante pour l'instant.
3. Pilotes : combien d'organisations, pour quelle durée, gratuits ou à prix réduit ?
4. L'Entreprise inclut-elle le module Événements de l'Agence ? (proposé : oui, il ne coûte rien de plus.)
5. L'organisation Entreprise peut-elle aussi gérer des clients à la manière d'une agence, ou seulement ses propres pages ? (proposé : seulement ses pages et ses voix, sans la gestion de clients.)

## 7. Mise à jour après la tranche 1 (constat au moment de la construire)
- **Les « pages » de l'offre sont les comptes gérés de l'organisation.** La règle de validation, le circuit, le tableau de bord et le journal portent sur les comptes gérés (un compte par page ou par marque) ; les comptes personnels des membres n'y sont pas soumis. L'Entreprise réutilise donc l'espace de l'organisation de l'Agence (« Mes clients », « À traiter », « Planning », « Suivi », « Résultats », « Équipe ») avec des plafonds différents : **3 utilisateurs et 5 comptes gérés (pages)**. Le plafond de 5 pages est donc, dans la tranche 1, le plafond de comptes gérés ; la tranche 4 précisera le décompte des pages LinkedIn d'un même compte géré.
- La réponse proposée à la question 5 (« seulement ses pages, sans clients ») se traduit ainsi : mêmes écrans que l'Agence, libellés à adapter (« clients » → « pages ») dans une tranche de vocabulaire, à ajouter avant l'ouverture de la vente.
- Le fichier `lib/gating.js` est gelé : un utilisateur Entreprise qui épuise ses minutes de média peut se voir proposer l'offre Agence (300 minutes). Sans gravité tant que l'offre est attribuée à la main ; à corriger avec le gel avant la vente en ligne.
