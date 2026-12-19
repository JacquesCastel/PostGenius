# Offre Entreprise : forfait et prix

Document de décision pour le gérant. **Décisions du gérant** : forfait à prix fixe de **149 € par mois** pour 3 utilisateurs ; **5 pages LinkedIn incluses**. Le reste (extensions, quotas, pilotes) est une proposition : rien n'est construit côté facturation.

Sources : `lib/plans.js` (prix actuels : Essentiel 19 €, Pro 49 €, Agence 129 €), `docs/audit-commercialisation/05-couts-exploitation.md` (coût IA estimé, non mesuré), `docs/entreprise/cahier-des-charges-offre-entreprise.md` (E7).

## 1. À qui s'adresse l'offre
Une entreprise de petite taille (15 à 20 posts par mois au total) dont plusieurs personnes écrivent ou valident des posts, sur une ou plusieurs pages LinkedIn, avec besoin de contrôle. Ce n'est pas l'offre Agence : l'Agence gère des **clients**, l'Entreprise gère des **collaborateurs**.

## 2. Le forfait

**149 € par mois** (annuel : 9 mois payés sur 12, soit **1 341 € par an**).

| Inclus | |
|---|---|
| Utilisateurs | **3** : 1 administrateur, 1 éditeur, 1 validateur |
| Pages LinkedIn | **5** |
| Validation | workflow configurable (jusqu'à 4 étapes), règle « aucun post ne part sans validation », rappels |
| Sécurité | double authentification, avec obligation possible pour toute l'équipe |
| Traçabilité | journal d'audit (qui a publié, qui avait validé), export CSV, conservation 12 mois minimum |
| Pilotage (E8) | **tableau de bord de l'organisation** : posts par auteur, par page, par thème, délais du circuit de validation, résultats avec leurs limites (nombre de posts, niveau de confiance). **À construire** : rien n'existe encore pour l'Entreprise (le suivi et le planning actuels sont ceux de l'Agence) |
| Contenu et statistiques | tout ce que contient Pro : posts illimités, images IA, campagnes, veille, statistiques des pages |

Positionnement : au-dessus de Pro (49 €) et un peu au-dessus de l'Agence (129 €), car le forfait ajoute ce que l'Agence n'a pas (circuit de validation, double authentification, journal d'audit).

## 3. Extensions (propositions)

| Élément | Prix proposé |
|---|---|
| Auteur supplémentaire (administrateur ou éditeur) | 49 € par mois |
| Validateur ou lecteur supplémentaire | 15 € par mois |
| Page LinkedIn au-delà de 5 | refusée, sur contact (décidé) |

## 4. Marge
Le coût IA estimé d'un compte Pro est de 3 à 5 € par mois ; deux auteurs coûtent donc 6 à 10 € par mois, pour 149 €. C'est une estimation de l'audit, **pas une mesure**. Le validateur et les pages ne coûtent presque rien.

## 5. Quotas
Proposition : mutualisés dans l'organisation. Base de Pro par auteur (50 images IA, 120 min de média, 60 min de dictée, 30 sources), posts illimités. Un plafond par personne à 3 fois sa part limite l'abus d'une seule personne.

## 6. Ce qu'il faut construire pour vendre
1. Une offre « Entreprise » dans `lib/plans.js` : 3 utilisateurs, 5 pages, rôles. Aujourd'hui l'Agence est fixée à 5 utilisateurs et le plafond de pages n'est pas appliqué par le code.
2. Tableau de bord de l'organisation (E8, effort M selon le cahier des charges) : posts par auteur, par page, par thème ; statistiques du circuit ; résultats avec leurs limites.
3. Facturation Stripe : un abonnement à 149 € et des extensions par quantité (auteur, validateur), avec prorata.
4. Quotas mutualisés (suivi par organisation).
5. Paiement par virement, bon de commande, facture avec TVA intracommunautaire (à vérifier, non vérifié).
6. Page de présentation honnête : « programme pilote » tant que le cahier des charges (E1, E2, E3, E6) et deux organisations pilotes ne sont pas réunis.
7. Contrat type et accord de sous-traitance (hors code, voir E6).

Ordre conseillé : pilotes gratuits ou à prix réduit d'abord, facturation ensuite, page publique en dernier.

## 7. Décisions à prendre
1. Prix des extensions : **décidé le 19 décembre 2026**, 49 € par auteur et 15 € par validateur ou lecteur, par mois.
2. Pages au-delà de 5 : **décidé le 19 décembre 2026**, refusées avec « sur contact » ; pas de page payante pour l'instant.
3. Quotas : mutualisés, comme proposé, ou par poste ?
4. Pilotes : combien d'organisations, à quel prix, pendant combien de temps ?
