# J. Analyse de l'export des contenus éditables (lecture seule)

Source : `export-contenus.json` généré le 2026-12-07 11:58 UTC sur le serveur de production, transmis par collage (2 parties, 18 articles + 4 pages). Aucune modification de code, de base ou de site. Les corrections ci-dessous sont des PROPOSITIONS en attente de validation.

## 1. Périmètre réel de la production
- 18 articles, tous publiés. Dernières modifications : article « C'est quoi Vercéa ? » le 2026-12-01 (le plus récent) ; lot de reprises le 2026-11-27.
- Contenus éditables en base : `page-mentions-legales` (11-26), `page-confidentialite` (12-01), `page-cgu` (11-30), `page-securite` (11-27).
- **Aucune ligne `landing`** en base : la page d'accueil affiche donc les valeurs par défaut du code (`lib/landing.js`), sans surcharge. Les défauts de `lib/footer-pages.js` sont surchargés pour les 4 pages ci-dessus.
- `lib/access.js` : `ACCESS_MODE = "open"` (constante dans le code, pas une variable d'environnement).

## 2. Constats P0 (promesse ou contradiction à traiter en premier)
| # | Où | Constat | Vérifié |
|---|----|---------|---------|
| E1 | Article « Commentaires → leads » (entier) ; articles « Page entreprise ou profil » et « Routine 30 min » ; `lib/planFeatures.js:17` | Promet une base de leads notés par IA, alimentée automatiquement par les commentaires de la page, + « comme l'exigent les règles de LinkedIn ». La fonction `lead_scoring` est coupée par la passerelle de conformité (`lib/compliance.js`, registre vide). | code |
| E2 | Page Sécurité (« Votre contrôle sur les données LinkedIn ») | Décrit comme actives la notation de contacts et les réponses aux commentaires (`lead_scoring`, `comment_reply_ai`, désactivées). | code |
| E3 | Confidentialité vs Sécurité | Confidentialité : « le nom, le poste et le commentaire » sont transmis à Anthropic pour la note. Sécurité : « jamais son nom ». Les deux ne peuvent pas être vraies. | texte |
| E4 | Page Sécurité « En bref » : « Rien n'est publié sans une action de votre part » | Contredit l'autopilot (publication autonome opt-in) décrit dans l'article d'accueil. | texte + code |
| E5 | Articles (5 articles) et CGU §3 | « Créez votre compte, 14 jours gratuits, sans carte » mais l'article « note du post » dit « demandez une invitation à la bêta (/beta) » alors que `ACCESS_MODE = "open"` : le parcours bêta est périmé. | code |

## 3. Constats P1 (exactitude, cohérence)
- Confidentialité (DB, modifiée 12-01) : phrase tronquée « …statistiques de votre profil LinkedIn est en cours. » ; ancien nom « LinkeePost » ; contact `contact@bywharf.com` (autres pages : `contact@vercea.app`) ; Stripe cité deux fois, Umami placé au milieu de la liste ; la transcription vocale par OpenAI n'apparaît pas dans la liste des sous-traitants (seulement « génération d'images »), alors que l'article « voix » renvoie à cette page pour l'indiquer.
- Confidentialité : « clauses contractuelles types » affirmées, alors que la signature des DPA des sous-traitants est un chantier ouvert côté Wharf : à vérifier avant maintien.
- Confidentialité : sauvegardes « jusqu'à 14 jours » ; la Sécurité précise que les 14 archives concernent les médias, la base étant sauvegardée par Neon : durée de la base non établie.
- Sécurité « En bref » : « données hébergées en Europe » ; les textes partent chez Anthropic et OpenAI (États-Unis). Nuance à porter dans la phrase d'ouverture.
- Mentions légales : « Directeur de la publication : Wharf » (une société) ; numéro de téléphone de l'hébergeur absent ; marque écrite « Vercea » sans accent. Questions pour juriste, non tranchées ici.
- Article « Publier sans rien inventer » : « un chiffre repris doit se retrouver dans l'une d'elles » reprend la formulation que l'article de correction du 16/11 reconnaît inexacte (le produit signale les chiffres absents, ne garantit rien). À aligner.
- Article « C'est quoi Vercéa ? » : « vous ne faites plus que valider » et « laissez le pilote automatique gérer de bout en bout » se contredisent ; l'autopilot est opt-in, avec seuil, et désactivé sur les comptes clients d'agence.
- Articles « horaires » et « carrousel » : chiffres tiers (« quatre études » pour trois sources citées ; « sans appel »), formulation causale « doublent ». Lien « voir notre article sur les formats » sans lien.
- Article « carrousel » : « plan de carrousel slide par slide » ; `lib/pdf.js` existe, la génération d'un vrai carrousel reste à confirmer.
- Liens internes vers `/fonctionnalites` et `/comment-ca-marche` dans 8 articles : pages concernées par les redirections 308 selon le flag `SITE_REDIRECTIONS`. Statut réel en production à confirmer.
- Article E4 (test des 70 textes) : lien « dépôt public du site » vers GitHub : accessibilité publique du dépôt à confirmer, sinon preuve inaccessible. Chiffre d'ouverture (2,8 contre 0,3) vs analyse de sensibilité (1,6 contre 0,1) : les deux sont publiés, la prudence est déjà dans le texte.

## 4. Vérifié conforme au code
Sources de la base de connaissances 5 / 30 / 100 (`lib/plans.js`) ; contrôle de forme exclu d'Essentiel ; limite MCP 60 appels/minute ; session support 2 h, session standard 30 j (`lib/sessionToken.js`) ; chiffrement via `lib/crypto.js` ; purge des leads à 48 h (`lib/leads.js`). Non vérifié : accès MCP réservé à Pro/Agence, 24 h profil commentateur, délai de grâce 7 jours, réinitialisation 1 h.

## 5. Corrections proposées (aucune appliquée)
1. Sécurité, Confidentialité, articles E1 : retirer ou conditionner (« disponible après validation LinkedIn ») les passages `lead_scoring` / `comment_reply_ai` ; aligner `planFeatures.js:17`. Décision à prendre : supprimer ou conditionner.
2. Harmoniser Confidentialité et Sécurité sur ce qui est envoyé à l'IA ; corriger la phrase tronquée, l'ancien nom, l'adresse de contact, les doublons.
3. Remplacer « Rien n'est publié sans une action de votre part » par une formulation exacte incluant l'autopilot opt-in.
4. Retirer `/beta` de l'article « note du post » ; confirmer l'accès en production.
5. Réécrire l'accroche de l'article d'accueil (validation ou autopilot, pas les deux comme synonymes).
6. Aligner l'article « sans rien inventer » sur l'article de correction ; corriger les formulations de benchmarks.
7. Mettre à jour les liens internes selon la décision sur les redirections.
8. Questions juristes : directeur de la publication, téléphone hébergeur, SCC, durée des sauvegardes, clause CGU sur l'autopilot.
Les textes de remplacement seront rédigés après validation des périmètres, puis appliqués par l'éditeur d'admin ou par PR, au choix.
