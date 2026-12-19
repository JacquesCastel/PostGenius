# Matrice des promesses — deuxième passe éditoriale V2

Chaque promesse commerciale est rattachée à sa preuve technique et à sa formulation retenue. « Preuve » = élément du dépôt (code ou document) qui l'établit ; les points marqués **À valider** n'ont pas pu être vérifiés sans accès à la production.

| Promesse | Preuve technique | Formulation retenue (V2) | Statut |
|---|---|---|---|
| Validation avant publication | `requireValidation` par défaut `true` ; validation réservée aux offres Pro et Agence (`COMPARE`, `lib/planFeatures.js`) | « Validation de chaque publication avant envoi » + mention de l'offre (Pro, Agence) ; l'exception du pilote automatique est dite en Méthode | Corrigé |
| Pilote automatique / publication autonome | `autoGenerate` ≠ `autoPublishThreshold` ; désactivés par défaut ; jamais pour les comptes clients d'agence | Jamais « tout est relu systématiquement » : la page Méthode expose l'exception | Corrigé |
| Programmation ≠ publication | Planification et envoi sont deux étapes distinctes | « Vous programmez, Vercéa n'envoie rien sans programmation validée » (pas de promesse de publication immédiate) | Conforme |
| Contrôle des chiffres | `figureCheck` : 6 alertes maximum, unités prises en compte, années seules ignorées, exclusions | « Identifiez les chiffres qui nécessitent votre attention. Un contrôle complémentaire à votre relecture. » Jamais « tout chiffre manquant est détecté » ; la présence d'un chiffre dans le contexte n'en prouve pas l'exactitude | Corrigé |
| Noms, citations, études | Non contrôlés par `figureCheck` | Dit explicitement sur Vérification | Conforme |
| Empreinte SHA-256 | Atteste l'intégrité du fichier publié, pas l'absence de sélection | Distinction intégrité du fichier / intégrité méthodologique | Corrigé (nouvelles pages) ; **ancienne page Vérification toujours en ligne avec SITE_PRODUIT : voir limites** |
| Contrôle de forme (7 critères) | Barème et poids inchangés dans `lib/scoring*` | « Un regard complémentaire sur la lisibilité de vos publications » ; ni évaluation stratégique, ni factuelle, ni prévision de performance | Conforme |
| Relecture indépendante | Statut expérimental | Toujours étiquetée « expérimental » ; gestes Confirmer/Modifier/Reformuler/Retirer rattachés à elle | Conforme |
| Sources affichées | Chaque post indique les sources utilisées | Reprise de la formulation du pack, avec renvoi à la correction publiée | Conforme |
| Enregistrement vocal | Non conservé ; seul le texte gardé l'est | Page Sécurité inchangée | Conforme |
| Isolement des comptes clients (agences) | Espace par client, lien de relecture privé, rapport lecture seule | « Sans mélanger leurs voix » = profils de rédaction distincts, pas une promesse de cloisonnement juridique | Conforme |
| Interactions LinkedIn (commenter, réagir) | Fonctions bloquées par `lib/compliance.js` (`comment_reply_ai`, `auto_engagement`) | Ligne retirée du comparatif V2 ; `lib/planFeatures.js` intact | Corrigé |
| Essai, résiliation, annuel | « 14 jours d'essai, sans carte bancaire, résiliable » ; annuel = « 3 mois offerts » (`ANNUAL_OFFER`) | Textes de la page Tarifs conservés | Conforme |
| Délai de réponse du contact « 24 h ouvrées » | Aucune preuve dans le dépôt | Retiré ; « Nous vous répondons à l'adresse que vous indiquez » | **À valider** (Jacques) |
| Disponibilité du coach | Dépend du plan et de la configuration | Non promise sur les pages commerciales | Conforme |
| Pilote Entreprise | Programme d'ouverture de l'offre | Aucune durée, aucune place, aucune condition financière du pilote ; fonctions d'organisation non disponibles listées (SSO, QR code 2FA, pages au-delà de 5) | Conforme |
| Offre Entreprise : 3 utilisateurs, 5 pages, rôles, circuit de validation, 2FA, journal CSV, tableau de bord, bilan mensuel | `lib/orgRoles.js`, `lib/auditKinds.js`, `lib/orgDashboard.js`, `lib/orgMonthlyDigest.js`, 2FA (lot 1) ; prix `lib/plans.js` et `lib/entrepriseSeats.js` | Page `/entreprises` : chaque ligne correspond à une fonction livrée ; prix tirés des sources ; « pas d'achat en ligne pour l'instant » | Conforme (Facturation Stripe non essayée) |
| Résultats E4 | `lib/e4Page.js`, compte rendu E4 | « Moteur historique, conditions de novembre 2026 » ; ne mesure pas l'efficacité du contrôle actuel | Corrigé |

## Note datée proposée pour E4 (soumise à validation, document historique non modifié)

Constat : la comparaison C (modèle Anthropic) contre B (modèle OpenAI) mélange moteur et modèle. Seule la comparaison C contre D (même fournisseur, prompts différents) isole l'effet du prompt. L'attribution de l'écart au prompt de Vercéa plutôt qu'au modèle repose donc sur C/D, pas sur C/B. Proposition : publier, à côté du compte rendu, une note datée qui le précise, sans effacer la rédaction d'origine. La page `/preuves/test-e4` reste intacte.

## Limites non résolues

- Existence en ligne de l'article `/blog/correction-ce-que-fait-reellement-le-controle-des-chiffres-de-vercea` non vérifiable ici (contenu en base) : lien posé, à contrôler sur la préproduction.
- Captures produit réelles : impossibles sans base de données ni modification de l'application ; les démonstrations restent des scénarios préparés à données fictives, signalés comme tels.
- Ancienne page Vérification (production) : phrase SHA-256 imprécise, corrigée seulement dans la version V2.
- Page Abonnement de l'application : le comparatif affiche toujours la ligne « Interactions LinkedIn » (hors périmètre).
- Contenus modifiables en base (articles de blog, textes Landing) à relire : aucune modification en production.
