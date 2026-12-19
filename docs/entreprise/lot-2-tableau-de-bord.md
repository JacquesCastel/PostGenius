# Offre Entreprise : lot 2, tableau de bord de l'organisation (E8)

Découpage en tranches de code, comme le lot 1 (`lot-1-decoupage.md`). Maquette : écran « Pilotage » de l'artefact des wireframes. Cahier des charges : point E8 (le « par auteur » qu'il mentionne est abandonné : seuls les posts comptent). **Rien n'est construit** ; ce document sert à décider de l'ordre et des questions ouvertes.

## 1. Ce que montre l'écran (maquette « Pilotage »)
- Quatre chiffres sur 30 jours : posts publiés, posts en attente de validation, délai moyen de validation, impressions.
- Publications et impressions par semaine, une courbe par page.
- Circuit de validation : posts par étape (rédigés, en validation, validés, publiés).
- Tableau « Par page et par voix » : posts, impressions, réactions, délai de validation.
- Filtres (période, page) et export.
- Mention imposée : les chiffres viennent de LinkedIn pour les comptes connectés ; **aucune tendance sous 8 posts mesurés** (même règle que le coach, `MIN_MEASURED` dans `lib/coach.js`).

## 2. Ce qui existe déjà (à réutiliser)
- Posts : `Draft` (statut, page visée `target`, date de publication `publishedAt`, état de validation `reviewState`, `reviewFlow`).
- Résultats LinkedIn : `PostPerformance` (impressions, réactions, commentaires, partages, clics à J+1 et J+7) et `StatSnapshot` (chiffres du jour par compte).
- Organisation : `Agency`, `AgencyMember`, comptes gérés `User.agencyId`, rôles (`lib/orgRoles.js`).
- Journal d'audit : qui a validé et publié, avec la page visée (lot 1, tranche 4).
- Bilan mensuel d'agence : `lib/agencyMonthlyDigest.js`, à adapter plutôt qu'à réécrire.

## 3. Deux points à connaître avant de décider
1. **Pas d'auteur sur un post, et ce n'est pas un manque.** Décision du gérant : pour les statistiques, ce sont les **posts** qui comptent, pas leurs auteurs. Le suivi de **qui fait quoi** est assuré à part, par le journal d'audit (tranches 6 et 7). L'écran est donc organisé **par page** (les comptes gérés) et **par voix personnelle** (le compte personnel de chaque membre), comme la maquette. Aucun champ « auteur » n'est ajouté.
2. **Pas de date de demande de validation.** On sait quand un post est validé, pas depuis quand il attendait. Le délai de validation exige une date, enregistrée à partir de maintenant (champ additif `Draft.reviewRequestedAt`). Avant, l'écran affiche « non disponible », jamais un chiffre inventé.

## 4. Les tranches

### Tranche 1. Calcul des indicateurs (sans écran, sans schéma)
- `lib/orgDashboardCore.js` (fonctions pures) et `lib/orgDashboard.js` (lecture en base) : périmètre de l'organisation (comptes gérés = pages, comptes des membres = voix personnelles), période, posts publiés, en attente, en erreur, par semaine, par page et par voix.
- Route `GET /api/agency/dashboard-org` réservée aux rôles autorisés (voir question 3).
- Tests : périmètre (jamais un compte d'une autre organisation), périodes, comptes vides.
- Critère : pour 30 jours, les nombres de posts publiés par page sont justes et ne comptent que l'organisation.

### Tranche 2. Résultats LinkedIn et niveau de confiance
- Impressions et réactions par page et par voix, depuis `PostPerformance` (palier le plus récent de chaque post).
- Nombre de posts **mesurés** affiché à côté de chaque chiffre ; sous 8 posts mesurés, pas de comparaison ni de tendance, seulement « n posts mesurés sur 8 nécessaires ».
- Comptes sans LinkedIn connecté : « pas de mesure », pas de zéro.
- Critère : aucun chiffre sans son nombre de posts mesurés, aucune tendance sous 8.

### Tranche 3. Circuit de validation : délais et étapes
- Schéma additif : `Draft.reviewRequestedAt DateTime?`, posée quand le post passe « à valider » (les endroits qui posent ce statut sont listés par `grep "à valider"` : routes de brouillons, de validation, d'événements, d'agence).
- Délai moyen et médian de validation, posts par étape (rédigés, en validation, validés, publiés), étape qui retient le plus de posts (goulot).
- Avant la mise en place : « non disponible » pour les anciens posts.
- Critère : un post demandé puis validé donne un délai exact ; un ancien post n'invente rien.
- Migration additive : `npx prisma db push`, sans `--accept-data-loss`, par le gérant.

### Tranche 4. L'écran « Résultats de l'organisation »
- Écran de la maquette : quatre chiffres, courbe par semaine, circuit par étape, tableau « Par page et par voix », filtres période et page.
- Dans le menu de l'organisation, à côté de Équipe.
- Même logique d'accès que la route. Texte de limites visible sur l'écran.
- Critère : un administrateur lit en un écran ce que publient les pages et ce que ça donne.

### Tranche 5. Export et bilan mensuel
- Export CSV de l'écran (mêmes filtres, mêmes protections que le journal d'audit).
- Bilan mensuel envoyé à l'équipe de l'organisation, adapté de `agencyMonthlyDigest`, avec la même règle des 8 posts mesurés.
- Critère : le bilan du mois arrive aux administrateurs, sans chiffre sous le seuil de confiance.

### Tranche 6. « Qui fait quoi » : création et modification tracées
- Nouveaux événements du journal d'audit (aucun changement de schéma) : **post créé**, **texte du post modifié**, **validation demandée** (post passé « à valider »).
- La création est tracée aux 9 endroits qui créent des brouillons (`app/api/drafts`, `events/[id]/generate`, `events/[id]/photo`, `lib/directPosts.js`, `lib/campaign.js`, `lib/campaignPlanStore.js`, `lib/editorial/autopilot.js`, `lib/repurpose.js`, `lib/mcp.js`). Les posts créés par l'IA, le pilote automatique ou une campagne sont notés « automatique », avec leur origine.
- La modification de texte est tracée une fois par session d'édition et par post, pas à chaque frappe (sinon le journal se noie). Le texte lui-même n'est jamais copié dans le journal, seulement la mention « modifié ».
- L'auteur est la personne réellement connectée, jamais le client géré (même règle que pour les autres événements).
- Critère : pour un post, le journal montre toute la chaîne : créé par, modifié par, validation demandée par, validé par, programmé par, publié.

### Tranche 7. Vue « par personne » dans le journal
- Dans l'écran « Journal d'audit », un onglet « Par personne » : pour la période et le filtre choisis, des compteurs par personne (posts créés, modifiés, validés, programmés, publiés, connexions) et la dernière activité.
- Une ligne « automatique » regroupe les actions du planificateur, du pilote automatique et des campagnes.
- Un clic sur une personne ouvre le journal filtré sur elle.
- Export CSV des compteurs, avec les mêmes protections que le journal.
- Réservé au propriétaire et aux administrateurs, comme le journal (c'est un suivi de personnes : jamais montré aux éditeurs, validateurs ou lecteurs).
- Critère : un administrateur sait en un coup d'œil qui a fait quoi cette semaine.

## 5. Ordre proposé
1, 2, 4, puis 3, puis 5. Les tranches 6 et 7 (suivi de qui fait quoi) ne dépendent pas de l'écran des résultats : elles peuvent passer en premier, car la tranche 6 commence à enregistrer dès son déploiement et un historique ne se rattrape pas. L'écran sort ainsi avec les résultats avant les délais, qui exigent un changement de schéma et du temps pour accumuler des données. Le délai de validation s'ajoute ensuite sans refaire l'écran.

## 6. Questions pour le gérant
1. Délai de validation : d'accord pour un champ additif avec « non disponible » pour l'historique ?
2. Qui voit l'écran : propriétaire et administrateurs seulement, ou aussi éditeurs et validateurs (la maquette montre « Résultats de l'organisation » dans le menu de tous) ?
3. L'écran fait partie du forfait à 149 € ; on le réserve à l'offre Entreprise dès sa sortie, ou on l'ouvre aux Agences aussi ?
