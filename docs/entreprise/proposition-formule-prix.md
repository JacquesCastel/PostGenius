# Offre Entreprise : proposition de formule et de prix

Document de décision pour le gérant. **Les chiffres ci-dessous sont des propositions, pas des décisions** : rien n'est construit côté facturation. Déjà tranché (17 décembre 2026) : tarification **au poste**.

Sources : `lib/plans.js` (prix actuels : Essentiel 19 €, Pro 49 €, Agence 129 €), `docs/audit-commercialisation/05-couts-exploitation.md` (coût IA estimé, non mesuré), `docs/entreprise/cahier-des-charges-offre-entreprise.md` (E7).

## 1. À qui s'adresse l'offre
Une entreprise **de petite taille (2 à 5 auteurs, 15 à 20 posts par mois au total)** dont plusieurs personnes écrivent ou valident des posts sur une ou plusieurs pages, avec besoin de contrôle (rôles, validation, journal, double authentification). Ce n'est pas l'offre Agence : l'Agence gère des **clients** pour 129 €, l'Entreprise gère des **collaborateurs** au poste.

## 2. Ce qui est inclus (déjà construit)
Rôles, validation interne et circuit configurable, double authentification (avec obligation possible), journal d'audit avec export CSV. Plus tout ce que contient Pro.

## 3. Proposition de prix

| Élément | Proposition | Raison |
|---|---|---|
| Poste « auteur » (propriétaire, administrateur, éditeur) | **59 € par mois et par poste** | Pro est à 49 € : l'Entreprise ajoute la gouvernance, soit environ 20 % de plus |
| Poste « validateur / lecteur » | **gratuit jusqu'à autant que de postes auteurs**, puis 15 € par mois | Ils ne génèrent presque aucun coût IA et poussent les directions à adopter l'outil ; un plafond évite l'abus |
| Minimum | **2 postes auteurs** (118 € par mois) | Une seule personne n'a pas besoin de l'offre Entreprise : Pro suffit |
| Pages LinkedIn | **5 pages incluses** dans l'offre de base (décision du gérant) ; au-delà, à fixer | Une page ne coûte presque rien à Vercéa : le coût vient des auteurs et de l'IA |
| Engagement annuel | **9 mois payés sur 12**, comme aujourd'hui | Déjà en place pour les autres offres |
| Remise par palier | **aucune au départ** | Avec 2 à 6 postes, un palier n'a pas de sens ; à revoir si une organisation dépasse 8 postes |

Exemples (mensuel / annuel à 9 mois payés) :
- 2 auteurs : 118 € par mois, 1 062 € par an.
- 3 auteurs + 1 validateur : 177 € par mois, 1 593 € par an.
- 5 auteurs + 2 validateurs : 295 € par mois, 2 655 € par an.

Marge : le coût IA estimé d'un compte Pro est de 3 à 5 € par mois, donc moins de 10 % de 59 €. C'est une estimation de l'audit, **pas une mesure**.

## 4. Quotas : mutualisés
Proposition : **mutualiser dans l'organisation** (un total, pas un total par personne) pour les images IA et les minutes de média, avec la base de Pro **par poste auteur** (50 images, 120 min de média, 60 min de dictée, 30 sources). Les posts restent illimités, comme en Pro. Avantage : une personne très active n'est pas bloquée tant que l'équipe reste dans la somme. Risque : un usage excessif d'une personne peut épuiser le total ; un plafond par personne à 3 fois sa part le limite.

## 5. Ce qu'il faut construire pour vendre
1. Nombre de postes par organisation et plafond d'utilisateurs lu dans l'offre (aujourd'hui fixe à 5 pour l'Agence).
2. Facturation Stripe **par quantité** : le nombre de postes suit les ajouts et retraits de membres, avec prorata ; deux lignes de prix (auteur, validateur au-delà du quota gratuit).
3. Quotas mutualisés (suivi par organisation).
4. Paiement par virement, bon de commande, facture avec TVA intracommunautaire (à vérifier, non vérifié).
5. Page de présentation honnête : « programme pilote » tant que le cahier des charges (E1, E2, E3, E6) et deux organisations pilotes ne sont pas réunis.
6. Contrat type et accord de sous-traitance (hors code, voir E6).

Le plafond de 5 pages n'est pas appliqué par le code aujourd'hui : il faudra le lire dans l'offre au moment de la connexion des pages.

Ordre conseillé : pilotes gratuits ou à prix réduit d'abord, facturation par quantité ensuite, page publique en dernier.

## 6. Décisions à prendre
1. Prix du poste auteur : 59 €, ou un autre chiffre ?
2. Validateurs et lecteurs : gratuits à parité avec les auteurs, comme proposé, ou payants dès le premier ?
3. Minimum de 2 postes : oui ou non ?
4. Quotas : mutualisés, comme proposé, ou par poste ?
5. Pages au-delà de 5 : refusées, sur contact, ou payantes (prix par page supplémentaire) ?
6. Pilotes : combien d'organisations, à quel prix (gratuit, ou remise), pendant combien de temps ?
