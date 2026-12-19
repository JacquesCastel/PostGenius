# Offre Entreprise : vérifier les écrans après déploiement

À faire avec un compte **propriétaire** d'une organisation Entreprise, puis (lignes marquées « autre compte ») avec un compte éditeur, validateur ou lecteur. Rien ici n'a été vu dans un navigateur par Claude : cette liste dit ce que le code doit afficher, c'est à vous de confirmer. Notez chaque écart avec une capture : une ligne par écart suffit.

Prérequis : déploiement des PR 651 à 654 faits (`git pull`, `npx prisma db push` sans `--accept-data-loss`, `./deploy.sh`).

## 1. Menu Organisation
- [ ] Le menu a un groupe **Organisation** : Membres et rôles, Types d'utilisateurs, Sécurité, Journal d'audit, Connaissance, Facturation.
- [ ] **Résultats** et **Ce qui marche** sont dans le menu (propriétaire et administrateurs).
- [ ] Autre compte (éditeur) : pas de Résultats, pas de Connaissance, pas de Sécurité.

## 2. Membres et rôles
- [ ] Une ligne de synthèse, une recherche, un filtre par rôle.
- [ ] Colonnes Personne, Rôle, Voix et pages autorisées, 2FA (« Activée » / « Non activée »).

## 3. Types d'utilisateurs
- [ ] Un tableau des droits par rôle (propriétaire, administrateur, éditeur, validateur, lecteur), avec une ligne « Valider en urgence, sans le circuit » cochée pour propriétaire et administrateur seulement.

## 4. Sécurité
- [ ] Un compteur de la double authentification et « Voir qui ne l'a pas activée ».
- [ ] « Relancer par e-mail » envoie un e-mail (une fois par heure au plus). Vérifier la réception.
- [ ] Case « Clés d'accès IA en lecture seule » : cochée, un assistant relié par clé ne peut plus créer de brouillon ni ajouter de source.
- [ ] Carte SSO « sur demande ».
- [ ] Il n'y a pas de réglage de durée de session (volontaire).

## 5. Journal d'audit
- [ ] Un tableau Date et heure, Personne, Événement, Détail, ouvert d'emblée.
- [ ] Après les essais ci-dessous, y retrouver : circuit modifié, droit d'usage d'une source modifié, personne extérieure ajoutée ou révoquée, validation d'urgence.

## 6. Facturation
- [ ] Places utilisées, lecteurs et validateurs, montant du prochain renouvellement (annuel = 9 mois).

## 7. Circuit de validation (Membres et rôles, règle « aucun post sans validation » activée)
- [ ] Un sélecteur **Pour** : « Toute l'organisation (par défaut) », puis les pages, puis les voix.
- [ ] Choisir une page : « Suit le circuit par défaut », « Aucune validation pour ce compte », « Circuit propre ». Enregistrer un circuit propre, recharger : il est conservé, la page est marquée « circuit propre ».
- [ ] Un post de cette page suit son circuit ; un post d'une autre page suit le circuit par défaut.
- [ ] Une étape peut être confiée à une **personne extérieure** (choix « Personne extérieure (lien privé) »).

## 8. Personnes extérieures
- [ ] Le bloc « Personnes extérieures » permet d'ajouter un nom et une adresse e-mail : un e-mail part avec le lien (utilisez une autre de vos adresses).
- [ ] Renvoyer le lien, Renouveler (l'ancien lien cesse de marcher), Révoquer (le lien cesse aussitôt).
- [ ] Confier une étape à cette personne, faire passer un post à cette étape : elle reçoit un e-mail dans les 15 minutes.
- [ ] Le lien `/relecture/…` ne montre que les posts de son étape, avec la page et l'étape. Valider ou demander une modification (commentaire obligatoire). Le journal d'audit enregistre la décision.
- [ ] Un lien révoqué ou modifié à la main affiche un message clair, sans rien d'autre.

## 9. File « À traiter » et fenêtre de validation
- [ ] La fenêtre s'ouvre en deux colonnes : le post à gauche ; à droite le circuit, le champ de décision, les contrôles (chiffres, score) et l'historique.
- [ ] « Demander une modification » exige un commentaire **et un motif** (chiffre, ton, format, autre).
- [ ] « Valider en urgence » n'apparaît que pour propriétaire et administrateur ; il exige une raison ; le post part et le journal garde la raison.
- [ ] Sur une étape extérieure, un membre qui clique « Valider » reçoit un message qui l'explique (pas une erreur technique).

## 10. Résultats
- [ ] Graphique des résultats et circuit côte à côte.
- [ ] Statistiques du circuit : posts passés en validation, délai médian, validés du premier coup, en retard sur le délai fixé.
- [ ] **Temps par étape du circuit** : un tableau, « Pas assez de posts » sous 8 posts mesurés (normal sur un compte neuf).
- [ ] Par validateur, motifs des demandes de modification, validations d'urgence, posts bloqués depuis plus de 48 h.

## 11. Ce qui marche
- [ ] Toutes les pages, par page, ou par voix (dès 30 posts mesurés), avec le nombre de posts mesurés ; aucun conseil sous le seuil.
- [ ] Case « Ouvrir ces conseils à toute l'équipe » : cochée, un éditeur voit « Ce qui marche » (pages seulement ; sa propre voix) ; décochée, il ne le voit plus.

## 12. Connaissance
- [ ] Tableau des sources de toutes les pages et voix : Source, Page ou voix, Ajoutée par, Qui peut l'utiliser ; filtre par compte.
- [ ] Mettre une source en « Administrateurs seulement » : un éditeur ne la voit plus dans « Mes connaissances », ne la reçoit pas parmi les sources suggérées, et un post généré par lui ne la cite pas.
- [ ] Une source ajoutée par un éditeur affiche son nom dans « Ajoutée par ».
- [ ] Générer un post avec un compte hors organisation (ou une source « Toute l'équipe ») : la rédaction se comporte comme avant (le moteur est resté gelé hors ce filtre).

## 13. Page publique
- [ ] `/tarifs` et l'accueil présentent l'offre Entreprise (149 € HT par mois, 3 utilisateurs, 5 pages).

## Écarts
Pour chaque écart : écran, ce que vous voyez, ce que la maquette montre, capture. Je corrige écran par écran, une PR chacun.
