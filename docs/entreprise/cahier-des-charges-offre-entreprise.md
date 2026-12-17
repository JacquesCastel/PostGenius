# Cahier des charges — offre Entreprise de Vercéa (projet)

Date : 17 décembre 2026. Statut : **brouillon à arbitrer par le gérant (Wharf SARL)**. Il part de l'état du code (lecture du schéma Prisma, de `lib/plans.js`, `lib/agency*.js`, `lib/accountSecurity.js`, `lib/approval.js`) et du site, qui présente aujourd'hui l'univers Entreprise comme un **programme pilote**, pas comme une offre (`components/site/EntreprisesV3.js`). Une ligne « absent » veut dire « rien trouvé dans le code ». Rien ici n'est promis publiquement.

## 1. Objectif
Permettre à une organisation (direction de la communication, 5 à 50 personnes) de faire parler ses savoir-faire sur LinkedIn : une connaissance commune, plusieurs porte-parole, une ligne éditoriale partagée, une validation interne, et des garanties de sécurité et de contrat que sa direction informatique et sa direction juridique peuvent accepter.

**Ce qu'une organisation fait que ni un expert ni une agence ne font :** elle a plusieurs auteurs internes (pas des clients séparés), elle valide en interne entre collègues, elle doit rendre des comptes (qui a fait quoi) et elle demande des garanties écrites.

## 2. Ce qui existe déjà et se réutilise
| Besoin | Existant |
|---|---|
| Plusieurs utilisateurs, cloisonnement | `Agency`, `AgencyMember` (rôles `owner` / `member`), `ClientAccess`, `restrictClients` |
| Notifications d'équipe | `AgencyNotification`, `lib/agencyNotify.js` |
| Profil de rédaction et charte partagés | `Agency.writingMaster`, `BrandKit` |
| Validation hors compte | `ApprovalLink`, `lib/approval.js` (lien privé, valider ou demander une modification) |
| Accès par assistant IA | `ApiKey`, OAuth MCP (`lib/mcp.js`) |
| Maîtrise des coûts IA | `Agency.aiMonthlyBudgetEur`, `lib/aiBudget.js` |
| RGPD, session | export et suppression (`lib/accountData.js`), révocation de session, confirmation d'e-mail |
| Hébergement, sauvegardes | Hetzner (Allemagne), Neon (UE), archive quotidienne |
| Registre des traitements | brouillon `docs/phase2/C-registre-traitements.md` |

## 3. Exigences
Priorité : **P1** = bloquant pour un premier contrat ; **P2** = demandé par la plupart des organisations ; **P3** = sur demande d'un client précis. Effort : S (jours), M (1 à 3 semaines), L (plus d'un mois). Les efforts sont des ordres de grandeur, à confirmer.

### E1. Rôles et validation interne — P1, effort M
- Rôles de l'organisation : **administrateur** (membres, facturation, sécurité), **éditeur** (rédige et programme), **relecteur / validateur** (valide, ne programme pas), **lecteur** (consulte posts et résultats). Aujourd'hui : `owner` et `member` seulement.
- Circuit de validation **interne** : un post passe à « à valider » ; un ou plusieurs validateurs désignés l'approuvent ou demandent une modification avec commentaire ; l'auteur est prévenu. Réutiliser le statut et les notifications existants ; la différence avec la validation client est que le validateur **a un compte** et est identifié.
- Règle configurable : « aucun post ne part sans validation » (extension du réglage existant, ligne à ligne par auteur).
- *Critère d'acceptation :* un éditeur ne peut pas programmer un post non validé quand la règle est active ; l'historique montre qui a validé et quand.

### E2. Connexion et sécurité des comptes — P1 (double authentification), P2 (SSO), effort M puis L
- **Double authentification** (application d'authentification, codes de secours) activable par l'utilisateur, et **imposable par l'administrateur** à toute l'organisation. Absent aujourd'hui.
- Politique de mot de passe configurable ; durée de session configurable.
- **SSO** (OIDC d'abord, SAML si demandé) et création automatique des comptes (SCIM) : P2/P3, uniquement sur demande ferme d'un pilote (effort L).
- *Critère :* un compte sans second facteur ne peut plus se connecter quand l'administrateur l'impose.

### E3. Journal d'audit visible par l'organisation — P1, effort M
- Journal par organisation : connexions, changements de rôle, ajout et retrait de membres, connexion ou déconnexion d'un compte LinkedIn, création, validation, programmation, publication et suppression d'un post, export de données.
- Consultable par l'administrateur, **exportable** (CSV), conservé au moins 12 mois. Aujourd'hui : `AdminAction` est réservé à votre administration ; `ActivityEvent` sert à l'exploitation (13 mois).
- *Critère :* un administrateur retrouve « qui a publié ce post, et qui l'avait validé ».

### E4. Connaissance partagée avec droits — P1, effort M à L
- Une **base de connaissances de l'organisation** : sources déposées une fois, utilisables par plusieurs auteurs (aujourd'hui la base est par compte).
- Visibilité par source : toute l'organisation / une équipe / privée à son auteur. Un auteur ne retrouve dans ses propositions que les sources qu'il a le droit de voir.
- Les règles actuelles restent : un fait n'est retenu que si ses chiffres figurent dans la source ; rien n'est retenu sans clic.
- *Critère :* une source marquée « équipe marketing » n'apparaît ni dans les propositions ni dans les « sources utilisées » d'un auteur d'une autre équipe.

### E5. Plusieurs voix, plusieurs pages — P1, effort M
- **Profils de porte-parole** : chaque auteur interne garde sa voix (profil de rédaction) ; un profil « organisation » (ligne éditoriale, mots à éviter) s'applique par-dessus (extension de `writingMaster`).
- Plusieurs **pages entreprise** LinkedIn rattachées à l'organisation (aujourd'hui : une page en Pro, une par client en Agence).
- Publication par un employé avec **son** compte LinkedIn, avec son consentement explicite, jamais en son nom sans autorisation.
- *Critère :* deux auteurs, deux voix, une même ligne éditoriale ; chaque post indique le compte qui publie.

### E6. Contrat, conformité, support — P1, effort S à M, **surtout hors code**
- **Accord de sous-traitance (DPA)** signable, annexe sur les sous-traitants (Hetzner, Neon, Anthropic, OpenAI, Brevo, Stripe) et leur localisation.
- Registre des traitements **validé** (le brouillon du 5 décembre est à valider) ; analyse d'impact si le client la demande.
- Dossier de sécurité remis sur demande : hébergement, chiffrement des accès LinkedIn, sauvegardes, gestion des incidents, ce que Vercéa n'a pas (ni SOC 2 ni ISO 27001 aujourd'hui, comme le dit déjà la page Sécurité).
- Engagement de **disponibilité** et de **temps de réponse du support** à définir (rien n'existe aujourd'hui : ne rien promettre avant d'avoir de quoi le tenir). Page d'état publique : P2.
- Option **sans IA tierce pour les données de tiers** : déjà vrai pour les leads (notation par règles). À étendre en garantie écrite si demandé.

### E7. Facturation d'entreprise — P2, effort M
- **Décision du gérant (17 décembre 2026) : tarification au poste** (un prix par utilisateur et par mois).
- Conséquences techniques, à construire : un nombre de postes par organisation ; la facturation Stripe par quantité (le nombre de postes suit les ajouts et retraits de membres, avec prorata) ; un plafond d'utilisateurs lu dans l'offre, comme `users` dans `lib/plans.js` aujourd'hui (fixe à 1 ou 5).
- Les quotas actuels sont par compte ou par client (posts, images IA, sources, minutes de dictée et de média). Il faut décider s'ils sont **par poste** ou **mutualisés** dans l'organisation.
- Ce qui reste à décider (aucun chiffre n'est fixé ici) : prix par poste ; nombre minimal de postes ; les lecteurs et validateurs comptent-ils comme des postes ; engagement mensuel ou annuel (l'annuel existe déjà : 9 mois payés sur 12) ; remise par palier.
- À vérifier d'abord (non vérifié) : paiement par virement, bon de commande, facture avec numéro de TVA intracommunautaire.

### E8. Résultats et pilotage — P2, effort M
- Tableau de bord de l'organisation : posts par auteur, par page, par thème ; résultats avec les limites déjà publiées (nombre de posts, niveau de confiance).
- Export mensuel (existant pour les agences : `lib/agencyMonthlyDigest.js`), à adapter à l'organisation.

## 4. Hors périmètre (à ne pas promettre)
Certification de sécurité, prévision de portée, publication automatique sans validation, engagement automatique, envoi de messages à des tiers, réponses suggérées par IA aux commentaires de tiers, et la base de leads tant que sa validation LinkedIn n'est pas faite (voir `docs/phase2/C-validation-leads-sans-ia.md`).

## 5. Ordre proposé
1. **Maintenant, sans code :** DPA, validation du registre des traitements, dossier de sécurité (E6). Ce sont eux qui bloquent un premier contrat.
2. **Avec les pilotes :** recueillir, auprès de 3 à 5 organisations, lesquelles de E1 à E5 sont bloquantes. Ne construire le SSO que sur demande ferme.
3. **Premier lot de code :** E1 (rôles et validation interne), E2 (double authentification), E3 (journal d'audit).
4. **Deuxième lot :** E4 (connaissance partagée avec droits), E5 (voix et pages multiples).
5. **Ensuite :** E7, E8, puis le SSO si demandé.

## 6. Questions à trancher par le gérant
- Cible : organisations de quelle taille (nombre d'auteurs, nombre de pages) ?
- ~~Modèle de prix~~ **Tranché : au poste.** Reste à fixer le prix par poste, le minimum de postes, le décompte des lecteurs et validateurs, et si les quotas sont par poste ou mutualisés (voir E7).
- Engagement de service (disponibilité, support) : lequel pouvez-vous tenir seul ?
- Combien de pilotes avant d'ouvrir l'offre, et gratuits ou payants ?
- Le gérant accepte-t-il de signer un DPA et de répondre à des questionnaires de sécurité ?

## 7. Critère pour passer de « programme pilote » à « offre »
Le site ne présente une offre Entreprise que lorsque : E1, E2 (double authentification), E3 et E6 sont livrés ; au moins deux organisations pilotes ont publié avec le dispositif ; un prix et un contrat type existent. Jusqu'alors, la page reste un programme pilote, sans promesse de fonction absente.
