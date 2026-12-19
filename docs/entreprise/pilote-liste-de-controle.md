# Premier pilote Entreprise : liste de contrôle

À suivre dans l'ordre, avec un compte de test d'abord, puis avec le vrai pilote. Rien ici n'a été essayé dans un navigateur ni sur la vraie base : **cette liste sert justement à le faire une première fois.** Cochez, et notez ce qui ne marche pas.

## 0. Mise en ligne
- [ ] Sur le serveur : `cd /opt/postgenius && git pull`, `npx prisma db push` (sans `--accept-data-loss`), puis `./deploy.sh`.
- [ ] Le contrôle `test-and-build` de GitHub est vert sur la dernière fusion (je ne l'ai jamais vérifié).
- [ ] `node scripts/demo-gel-check.mjs` affiche « Gel respecté : 31 fichiers conformes aux empreintes publiées. »

## 1. Prix Stripe (une seule fois, avant tout paiement)
- [ ] Dans Stripe, créer six prix récurrents en euros : forfait 149 €/mois et 1 341 €/an, auteur 49 €/mois et 441 €/an, validateur ou lecteur 15 €/mois et 135 €/an.
- [ ] Renseigner les six variables `STRIPE_PRICE_ENTREPRISE_*` sur le serveur (liste dans `STRIPE.md`), puis relancer `./deploy.sh`.
- [ ] Ne pas coller de clé dans une discussion : les saisir uniquement sur le serveur.

## 2. Attribution du pilote
- [ ] Administration, ligne du compte du propriétaire de l'organisation : choisir l'offre **Entreprise** (ou le menu « Pilote Entreprise… » : 30, 60 ou 90 jours, accès offert sans Stripe).
- [ ] Le propriétaire se reconnecte : il arrive sur l'écran d'organisation, le menu parle de **Pages** (et non de Clients), l'en-tête dit « Entreprise ».
- [ ] « Abonnement » n'affiche pas les cartes Agence à sa place : il voit l'encart « Souscrire l'offre Entreprise ».
- [ ] Si l'organisation existait déjà, le journal contient « Offre attribuée par l'administration Vercéa ».
- [ ] Un compte géré (une page) ne peut pas recevoir le pilote : le menu doit être refusé avec un message.

## 3. Pages et plafonds
- [ ] Créer une page (compte géré) : « 1 page LinkedIn sur 5 » apparaît seulement après avoir connecté LinkedIn ; créer jusqu'à 5 pages gérées ; la 6ᵉ est refusée avec « écrivez-nous ».
- [ ] Connecter la page LinkedIn d'une page : elle apparaît dans « Mes pages ». Si le compte LinkedIn administre plus de pages que la place restante, les pages en trop sont refusées avec « Votre offre inclut 5 pages LinkedIn. Pour en ajouter, écrivez-nous. » et aucune page déjà connectée n'est retirée.
- [ ] Vérifier qu'on ne peut pas publier sur une page refusée.

## 4. Équipe et rôles
- [ ] Inviter un administrateur, un éditeur, un validateur : chacun reçoit l'e-mail, crée son compte, arrive avec le bon rôle (un invité arrive éditeur, le propriétaire change ensuite son rôle).
- [ ] Un éditeur ne voit ni Équipe ni Journal ; un validateur ne peut que valider ; un lecteur ne peut rien modifier.
- [ ] Une 4ᵉ invitation, **sans abonnement**, est refusée (« Votre organisation compte déjà 3 utilisateurs… écrivez-nous »), et un e-mail part à l'équipe Vercéa, une seule fois.

## 5. Circuit de validation, double authentification, journal
- [ ] Réglage de la validation : un post d'un éditeur passe « à valider », le validateur le valide ou demande une modification, et le post n'est programmé qu'après validation.
- [ ] Double authentification : activer pour un administrateur, puis exiger pour l'organisation ; se reconnecter avec le code. (Pas de QR code : saisie de la clé. Les clés d'API et le MCP contournent la 2FA.)
- [ ] Journal : les événements apparaissent (connexion, post créé, validation demandée, validé, programmé, publié, page visée) ; l'export CSV s'ouvre dans un tableur ; l'onglet « Par personne » est cohérent.
- [ ] Tableau de bord « Résultats » (propriétaire et administrateurs seulement) : chiffres avec leur nombre de posts mesurés ; « Non disponible » pour le délai de validation des posts demandés avant la mise en ligne.

## 6. Paiement (carte de test d'abord)
- [ ] Idéalement dans un environnement Stripe en mode test avec ses propres clés ; **pas d'essai sur le vrai compte sans votre accord.**
- [ ] « Souscrire l'offre Entreprise » : la page de paiement Stripe affiche le forfait ; après paiement, « Abonnement » indique l'offre active.
- [ ] Inviter puis faire accepter un 4ᵉ auteur : une ligne « auteur en plus » (49 €) apparaît dans l'abonnement Stripe, au prorata ; le plafond d'utilisateurs monte à 25.
- [ ] Passer ce membre de éditeur à validateur : la ligne passe à 15 € (ou disparaît tant que les 3 places incluses suffisent) ; le retirer : la ligne diminue ou disparaît.
- [ ] Débrancher volontairement Stripe (clé erronée sur un essai) : l'ajout d'un membre ne doit pas échouer ; une ligne `[places]` apparaît dans les journaux du serveur, et la tâche horaire réessaie.
- [ ] Changer d'offre ou d'intervalle depuis l'application : message « écrivez-nous » (prévu).

## 7. Fin de période
- [ ] Avec un pilote de durée courte : un e-mail part 3 jours avant la fin (« essai ou accès offert »), un autre à la fin ; l'accès est suspendu à l'échéance, jamais en silence.
- [ ] Souscrire avant l'échéance : l'accès continue sans coupure.

## 8. Hors code (à prévoir avant un client réel)
- [ ] Contrat type, accord de sous-traitance des données (DPA), registre des traitements : non rédigés.
- [ ] Virement, bon de commande, TVA intracommunautaire : non vérifiés ; aujourd'hui seul le paiement par carte via Stripe est prévu.
- [ ] Conditions du pilote : combien d'organisations, quelle durée, gratuit ou à prix réduit (question ouverte).

## Limites connues à dire au pilote
- Les campagnes lancées par une personne apparaissent comme « automatiques » dans le journal.
- Le journal ne contient que les événements postérieurs à la mise en ligne.
- Un validateur peut valider son propre post.
- Une seule règle de validation par organisation.
- Les écrans secondaires (lien de validation par le client, rapports, quotas, e-mails) disent encore « client ».
- Un utilisateur Entreprise à court de minutes de média peut se voir proposer l'offre Agence.
