# VERCÉA — AUDIT MARKETING DU SITE COMMERCIAL — V1

Rapport consolidé des cinq lots (positionnement, preuves, segmentation, éditorial/SEO/GEO, cohérence et conformité), destiné à la validation stratégique, marketing, commerciale et UX, et conçu pour être **challengé** (notamment par ChatGPT) avant toute décision.

- Date : 7 décembre 2026. Auteur : Claude (assistant de développement de Wharf SARL). Document **autonome** : annexes jointes dans `docs/audit-marketing-site-v1/annexes/`.
- **Statut : propositions. Aucune page créée, aucune navigation modifiée, aucun article touché, aucun déploiement.**
- Convention de lecture : **[F]** fait vérifié dans le dépôt ou un document cité · **[H]** hypothèse · **[R]** recommandation · **[D]** décision à prendre par vous.

## 0. Limites et biais de ce rapport (à lire d'abord)
1. **Le « prompt directeur Vercéa » et les « conclusions validées de l'audit initial » n'ont jamais été retrouvés** (dépôt, Notion). Les lots appliquent vos briefs, `docs/audit-commercialisation/`, `docs/site/strategie-communication-commercialisation.md` et l'évaluation F2 (`docs/phase2/F-intelligence-editoriale/`). **Tout ce rapport est à contrôler contre le prompt directeur.** Les cinq « prompts opérationnels » dont vous parlez correspondent à vos Lots 01 à 05 ; l'étude marketing elle-même (besoins, personas) ne m'a pas été transmise (voir F).
2. **Je n'ai accès ni à la production, ni à la base de données, ni au réseau.** Inconnus : état réel des drapeaux `SITE_*`, texte des 18 articles (en base), textes éditables des pages légales/accueil historique, sitemap du 5 décembre, audience. Dernier état documenté (`docs/site/ouverture-des-pages.md`, fin novembre) : `SITE_PRODUIT` ouvert ; `SITE_PREUVES`, `SITE_ACCUEIL`, `SITE_APROPOS`, `SITE_LEGAL`, `SITE_REDIRECTIONS` fermés.
3. Aucune mesure de trafic, de volume de recherche, de position, de performance (Lighthouse) ni d'accessibilité réelle n'a été faite ni inventée.
4. Les wireframes sont des maquettes de zonage (rôles des blocs), pas des designs.

---
# A. SYNTHÈSE EXÉCUTIVE

## A.1 État des lieux du site commercial [F]
- Site Next.js ; deux accueils (`HomeV2` nouvelle, `LegacyHome` éditable en base) ; pages produit (`/produit`, `/produit/methode`, `/produit/verification`), preuves (`/preuves`, `/preuves/test-e4`), `/scoring`, `/agences`, `/tarifs`, `/a-propos`, `/legal` + anciennes pages légales, `/securite`, `/privacy-policy`, `/contact`, `/blog` (18 articles en base), pages historiques `/fonctionnalites` et `/comment-ca-marche`. Les pages sont ouvertes par drapeaux `SITE_*` ; un lien n'apparaît que si sa page est ouverte.
- Positionnement actuel : **« rédacteur de posts LinkedIn avec contrôle des chiffres »**, signature « Vos sources, vos consignes, votre voix. ».
- Plans : Essentiel 19 €, Pro 49 €, Agence 129 € HT/mois (25 clients, 5 utilisateurs), essai 14 jours ; offre annuelle (9 mois payés). Aucun plan « Entreprise ».
- Mesure : Umami sans cookie + `SiteVisit` (pages vues, source, utm). Aucun événement de conversion.
- Preuves publiées : **une seule expérience (E4)**, un mécanisme de contrôle des chiffres, un contrôle de forme à règles fixes.

## A.2 Principaux constats
1. **Véracité (Lot 05) — le plus urgent.** [F] Des fonctions **désactivées pour conformité LinkedIn** restent annoncées : leads notés par l'IA et commenter/réagir à n'importe quel post (`/tarifs` via `lib/planFeatures.js`, `/fonctionnalites`), suggestions de réponses aux commentaires (`/comment-ca-marche`). La page Sécurité dit « rien n'est publié sans une action de votre part » alors que le pilote automatique, s'il est activé, programme sans validation. Les CGU parlent de tarifs « sur la page d'accueil » et d'un abonnement « mensuel » alors qu'une offre annuelle existe.
2. **Positionnement (Lot 01).** [F] Le premier écran vend une fonctionnalité (rédiger des posts), pas un métier ; le problème professionnel n'apparaît nulle part. [F] F2 : le produit est fort en production et pilotage, **faible en stratégie amont** → le territoire « communication éditoriale » est tenable **à condition** de ne pas survendre l'« intelligence éditoriale ».
3. **Preuves (Lot 02).** [F] Sur 16 promesses, 3 reposent sur un résultat publié, 6 sur un mécanisme documenté, 4 sur des documents internes, 2 sur rien (gain de temps/rentabilité ; fonctionnement sur de vrais documents), la dernière étant une règle de marque (aucune promesse de portée). E4 est rigoureux mais étroit ; une tension existe avec l'évaluation interne (13 textes sur 18 avec invention bloquante sur briefs incomplets).
4. **Segmentation (Lot 03).** [F] Aucune page ne parle aux consultants/experts ni aux entreprises ; `/agences` existe. [F] Il n'existe ni cas client, ni plan Entreprise, ni démonstration authentique (`content/demo-editoriale.json` est vide).
5. **Éditorial (Lot 04).** [F] Les articles retraçables (12 sur 18) sont centrés LinkedIn ; 0 article sur l'organisation des agences ; pas d'auteur nommé ni de sources ; images de couverture avec `alt` vide. [H] État actuel des 6 autres non vérifiable.

## A.3 Forces / faiblesses
| Forces | Faiblesses |
|---|---|
| Ton honnête, limites écrites (pages Vérification, Scoring, E4, À propos) | Promesses obsolètes encore publiées (Lot 05 A1–A4) |
| Contrôle des chiffres et de forme déterministes, documentés et testés | Positionnement = fonctionnalité LinkedIn ; segments non adressés |
| Test E4 publié avec protocole figé, empreintes, limites | Une seule expérience ; rien sur documents réels, rien sur la valeur économique |
| Prix et quotas à source unique (`lib/plans.js`) | CGU en écart ; textes éditables non relus |
| Isolation interclients testée (interne) | Pas de preuve publiée du cloisonnement ; pas de cas clients |
| 656 tests passent, aucun lien interne cassé | Pas de mesure de conversion ; auteurs et sources absents du blog |

## A.4 Écarts avec la stratégie marketing définie [H/F]
Je n'ai pas la stratégie validée (cf. limite 1). Écarts observés contre vos briefs : territoire éditorial limité à LinkedIn ; trois univers (Expert, Studio, Business) sans pages ; absence de parcours par cible ; preuves non reliées aux promesses ; promesses non étayées.

## A.5 Opportunités [R]
Le **différenciateur défendable est la vérifiabilité** (contrôle des chiffres + E4 + limites publiques) : aucun concurrent de la veille n'a été comparé ici sur ce point [H]. S'y adosser plutôt qu'à « l'intelligence » (non prouvée).

## A.6 Décisions nécessitant validation (liste maîtresse)
| ID | Décision | Reco |
|---|---|---|
| D1 | Retirer ou marquer « sous réserve » les promesses désactivées (Lot 05 A1–A4) | Retirer maintenant |
| D2 | Ordre : correction de véracité **avant** tout repositionnement | Oui |
| D3 | Maintenir le territoire « logiciel de communication éditoriale » ou recentrer sur « communication vérifiable » | Voir G.2 |
| D4 | Nombre de pages nouvelles (6 vs 3–4) et ordre | Phasé, voir G.3 |
| D5 | Ouvrir `SITE_PREUVES`, `SITE_ACCUEIL`, `SITE_REDIRECTIONS` | À arbitrer avec G.1 |
| D6 | Signature des articles (auteur nommé) | À décider |
| D7 | Texte juridique (CGU, mentions, transferts hors UE) | Juriste |
| D8 | Fournir prompt directeur, étude marketing, export des textes en base | Indispensable |

---
# B. INVENTAIRE EXHAUSTIF DES URLS EXISTANTES

Source des routes : `app/**/page.js`, `app/sitemap.js`, `lib/siteNav.js`. « Drapeau » = condition d'ouverture. CTA = liens principaux relevés dans le code. Le sitemap statique liste : `/`, `/fonctionnalites`, `/comment-ca-marche`, `/scoring`, `/tarifs`, `/blog`, `/contact`, `/mentions-legales`, `/cgu`, `/confidentialite`, `/securite`, `/privacy-policy` + pages ouvertes par drapeau + articles publiés.

## B.1 Pages commerciales et produit
| URL | Contenu actuel [F] | Fonction commerciale | Cible | Messages principaux | CTA | Préconisation [R] | Modifications envisagées | À préserver |
|---|---|---|---|---|---|---|---|---|
| `/` (`HomeV2`, drapeau `SITE_ACCUEIL`, sinon `LegacyHome` éditable en base) | Triptyque « Vos sources, / vos consignes, / votre voix. », exemple fictif « 37 % » signalé, trois gestes, deux contrôles, preuves E4, « ce que nous ne promettons pas », offres, FAQ | Acquisition + orientation | Indépendants, dirigeants (implicite) | Rédaction à partir de vos sources ; chiffre absent signalé | `JOIN_HREF` (/app ou bêta), /tarifs, /produit/methode, /produit/verification, /scoring, /preuves, /agences | Repositionner autour du problème professionnel (Lot 01) **après** correction de véracité ; ajouter « Pour qui » | Z1–Z10 du Lot 01 | Triptyque (signature), exemple fictif, limites, FAQ, offres |
| `/produit` | « De vos sources à un post relu » : 4 étapes, 6 blocs (matière, voix, publier, mesurer, équipe et clients, assistants IA), deux contrôles, sécurité, méthode | Explication produit | Utilisateur en évaluation | Chaîne sources → relecture → pilotage ; limites (« il ne prétend pas deviner l'algorithme ») | /securite, /scoring, /produit/verification, /produit/methode | Réorganiser par pôles (Lot 01 Z1–Z9) **sans retirer aucune puce** ; copilote/conseils sous pastille tant que le drapeau est incertain | Zoning par pôle ; liens preuve par pôle | Toutes les puces, pastilles d'offre, honnêteté |
| `/produit/methode` | Qui fait quoi (IA / code / vous) à chaque étape ; contrôle des consignes ; pilote automatique désactivé par défaut ; étiquettes « En test » | Confiance, méthode | Évaluateur exigeant | Aucune modification silencieuse ; sources non citées dans le texte | lien vers preuves E4 | Conserver ; ajouter « ce que cette page est : méthode, pas mesure » et distinction avec l'intelligence éditoriale (Lot 02) | Retouches minimales ; aligner « rien n'est publié sans votre action » (Lot 05 A5) | Structure IA/Code/Vous |
| `/produit/verification` | Exemple fictif ; ce que fait le contrôle (nombre absent signalé, équivalences d'unités) et ne fait pas (noms, citations, études) ; empreintes SHA-256 | Preuve de méthode | Pro de la communication, direction | « Il signale, il ne prouve pas » | → /preuves | Conserver ; **ne jamais citer un taux de détection** (P5 non publié) ; ajouter l'encart « efficacité non encore mesurée publiquement » si vous le validez (A3 Lot 02) | Liens vers correction et E4 | Tout le texte actuel |
| `/scoring` | Contrôle de forme : note sur 100, 7 critères (accroche 25, longueur 25, question 10, hashtags 10, format 10, émojis 10, CTA 10), « ce que la note ne dit pas » | Preuve de rigueur | Rédacteurs LinkedIn | Même texte = même note ; ne prédit pas les vues | JOIN_HREF, /produit/verification | Conserver ; distinguer scoring (forme) / vérification (nombres) / intelligence éditoriale | Phrase de distinction | Exemple fictif, limites, test de cohérence page/code |
| `/preuves` (`SITE_PREUVES`) | Ce qui est prouvé et comment : protocole figé avant, textes en entier, limites écrites ; liens E4 | Preuve | Évaluateurs | « Vérifiable sans nous croire » | → /preuves/test-e4, dépôt | Enrichir en 4 familles (Lot 02), **ajouter la ligne « travail futur »** pour les preuves absentes | Familles, fiche preuve standard | Ton et limites |
| `/preuves/test-e4` | Test E4 : 70 textes, 7 conditions, 0,3 élément inventé/post (C) vs 6,5/2,8/2,4 ; analyse de sensibilité ; limites ; « alors LinkeePost » | Preuve | idem | Dans notre test… | liens annexes | **Ne pas modifier un résultat** ; ajouter phrase de périmètre « briefs incomplets non couverts » (A2 Lot 02) | Phrase de périmètre | Chiffres, limites, mention de l'ancien nom |
| `/agences` (`SITE_AGENCES`) | Un compte par client, validation par lien privé, relance 3 j, équipe (5), affectation et cloisonnement, rapport mensuel, pages entreprise, prix 129 € | Conversion Studio | Agences | « Un prix pour l'agence, pas par client » | /contact, JOIN_HREF, /tarifs, /produit/methode | **Enrichir, pas dupliquer** (Lot 03) ; inverser CTA : « Voir l'outil avec vos cas » d'abord | Sections problème/enjeux/situation/preuve/objections | Contenu actuel, prix |
| `/tarifs` | Trois cartes (19/49/129), bascule mensuel/annuel, comparatif détaillé (`lib/planFeatures.js`), astérisque « usage raisonnable » | Conversion | Tous | 14 jours sans carte | JOIN_HREF, /agences, /produit/methode, /contact | **Corriger d'abord** (Lot 05 A1, A3) | Retirer lignes leads et interactions ; lien vers limites techniques | Prix, quotas (source `plans.js`) |
| `/a-propos` (`SITE_APROPOS`) | Règles de la maison (« dans notre test »), FAQ honnête (portée non promise, enregistrement vocal non conservé) | Confiance | Tous | Montrer les limites | /securite, /produit/methode, /preuves/test-e4, /contact | Ajouter **auteurs/équipe nommés** si acceptés (D6) | Bloc auteurs | Ton |
| `/contact` | Formulaire (avant-vente & démo, support, réponse < 24 h ouvrées) → `/api/contact` limité en débit | Conversion | Tous | Démo, devis | formulaire | Ajouter champ `segment` (Lot 03) | Champ facultatif | Limitation de débit |
| `/beta` | Bêta fermée, demande d'invitation par e-mail ; **noindex** | Conversion (bêta) | Testeurs | Accès limité | mailto | Conserver tant que bêta ; évolue en `/programme-pilote` ? (D4) | — | noindex |
| `/demo-editoriale` | Prototype « Prise de parole en préparation », aucun exemple authentique ; **noindex** | — | — | — | — | Ne pas promouvoir ; absorber dans `/demonstrations` (Lot 03) ou laisser | — | noindex, pas d'IA à la visite |
| `/motion` | Animation « Vercéa en 40 secondes » ; **noindex** | Outil de communication | Interne | — | — | Aucun changement | — | noindex |
| `/fonctionnalites` | Pipeline en 11 étapes, sections par fonction ; **annonce leads, interactions, base de leads** ; titre « piloter votre LinkedIn » | Historique : détail produit | Évaluateurs | Tout-en-un LinkedIn | JOIN_HREF, /tarifs, /securite, /scoring | **Priorité 1 de correction** (Lot 05 A2, A3) ou redirection 308 vers `/produit` (prévue par `lib/redirections.js`, `SITE_REDIRECTIONS`) — voir G.1 | Retrait des sections Leads/Interactions ; ou redirection | Ne pas perdre le contenu non obsolète |
| `/comment-ca-marche` | 5 étapes ; annonce « commentez et répondez… suggestions » (obsolète) | Historique | Évaluateurs | Étape par étape | JOIN_HREF, /fonctionnalites | Idem ; redirection prévue vers `/produit/methode` | Idem | — |

## B.2 Confiance, légal, ressources
| URL | Contenu actuel | Fonction | Cible | Préconisation | À préserver |
|---|---|---|---|---|---|
| `/securite` | Hébergement (Hetzner DE, Neon Francfort), accès, mots de passe/sessions/jetons, contrôle des données LinkedIn, absence de SOC 2/ISO 27001 ; texte éditable en base | Confiance | Direction, DPO | Reformuler « rien n'est publié sans votre action » (A5) ; test texte↔code des durées | Franchise sur les certifications |
| `/privacy-policy`, `/privacy` (→ redirige) | Politique en anglais, sous-traitants mis à jour (#493) | Conformité (exigence plateformes) | Plateformes, DPO | Maintenir synchronisée avec `/confidentialite` | Redirection `/privacy` |
| `/confidentialite`, `/cgu`, `/mentions-legales` | Textes par défaut + éditables en base ; espaces « [À COMPLÉTER] » possibles | Conformité | Tous | Relecture en ligne + juriste (A6, A7) | — |
| `/legal` (`SITE_LEGAL`) | Page unifiée, s'ouvre quand plus aucun « À COMPLÉTER » | Conformité | Tous | Ouvrir après relecture | Garde-fou « À COMPLÉTER » |
| `/blog` | Liste, article mis en avant, CTA essai | Acquisition organique | Large | Lot 04 | — |
| `/blog/[slug]` (18) | Articles Markdown en base ; JSON-LD `Article` (auteur = Organization) ; canonical | Acquisition, autorité | Indépendants, dirigeants | Voir C.4 / Annexe 3 ; retouches ciblées | **Toutes les URLs** ; 2 anciennes adresses redirigent déjà |

## B.3 Pages techniques (hors périmètre commercial, listées pour exhaustivité)
`/app` (application et inscription, `ACCESS_MODE`), `/valider/[token]` et `/rapport/[token]` (liens privés clients, non indexés), `/reset-password`, `/verify-email`, `/oauth/*`, `/api/*`. Non modifiées.

## B.4 Pages absentes mais prévues (Lot 03)
`/consultants-experts`, `/entreprises`, `/demonstrations`, `/programme-pilote`, `/cas-d-usage` : voir E.

---
# C. RESTITUTION DES CINQ LOTS

Sources détaillées en annexe 1 (`annexes/lots-sources/`). Branches : voir I.

## C.1 Lot 01 — Repositionnement commercial
**Diagnostic [F].** Le premier écran de l'accueil et la page Produit sont organisés autour du post et de la fonction ; aucune page ne pose le problème professionnel. F2 : fort en production/pilotage, faible en stratégie amont.
**Analyse.** Cinq pôles proposés — Connaissance, Intelligence éditoriale, Conception, Production, Pilotage — chacun relié à des capacités vérifiées, avec maturité et « ce qu'on ne dit pas » (`01-socle-commun.md` §2). LinkedIn reste « premier terrain d'application », pas le territoire ; Instagram/Facebook/TikTok non mentionnés (revue Meta non obtenue ; TikTok non implémenté).
**Recommandations [R].** Accueil en 10 zones (hero problème → cartes de problèmes → chaîne des pôles → LinkedIn en pratique → deux contrôles → preuves et limites → pour qui → offres → FAQ étendue → CTA) ; Produit par pôles avec 4 temps (problème / ce que fait Vercéa / ce qui est vérifié / limites) ; Agences : CTA « voir l'outil avec vos cas » en premier ; À propos et article de présentation (structure seulement, texte non lu).
**Justification.** Chaque pôle s'ouvre par le problème puis la capacité puis la limite puis la preuve ; aucune perte de contenu ni d'URL ; charte, tarifs inchangés.
**Livrables.** `01-socle-commun.md`, `02-pages.md`, `wireframes.html` (annexe 2a). **Wireframes : oui, desktop + mobile pour 5 pages.**
**Dépendances.** Prompt directeur ; état de `SITE_ACCUEIL` ; état des drapeaux copilote/conseils ; correction de véracité (Lot 05) avant publication ; liens conditionnés aux drapeaux.
**Risques.** Survendre l'« intelligence éditoriale » (F2) ; régression des tests source-string sur les pages ; accueil historique éditable en base non couvert par le code.
**À arbitrer.** A1 accueil en ligne ; A2 métadonnées ; A3 nom du pôle « Intelligence éditoriale » (garder seulement si ses limites sont affichées) ; A4 drapeaux copilote/conseils en production ; A5 cadrage « par client » ; A6 témoignages (aucun aujourd'hui) ; titre de l'article.

## C.2 Lot 02 — Méthode, vérification et preuves
**Diagnostic [F].** 10 preuves inventoriées (P1–P10) : seules P1/P2 (E4), P3 (correction), P4 (mécanisme), P7 (forme) sont publiées ; P5, P6, P8, P9 non ; P10 interne.
**Analyse.** Cinq registres à ne pas mélanger (méthode, vérification, scoring, résultats expérimentaux, résultats commerciaux futurs) + un sixième, l'intelligence éditoriale (interprétative, non vérifiée par le code). Sept règles de non-élargissement R1–R7. Matrice de 16 promesses → niveaux A–D.
**Recommandations.** Retouches minimales de `/produit/methode`, `/produit/verification`, `/scoring`, `/preuves/test-e4` ; `/preuves` en 4 familles avec « travail futur » explicite ; fiche preuve standard ; maillage promesse → preuve.
**Justification.** Une promesse nouvelle n'est publiée qu'avec une ligne de matrice et un niveau A–C ; D bloque.
**Livrables.** 4 documents + `wireframes.html` (annexe 2b). **Wireframes : oui (5 pages).**
**Dépendances.** `SITE_PREUVES` ; relecture des brouillons P5/P6 avant toute citation ; test pour `factIsGrounded` (aucun trouvé).
**Risques.** Citer E4 hors périmètre ; tension E4 (0,3/post) vs P8 (13/18 avec invention bloquante sur briefs incomplets) ; mention de l'ancien nom LinkeePost.
**À arbitrer.** A1 visibilité des preuves ; A2 phrase de périmètre ; A3 dire que l'efficacité de « Chiffres à vérifier » n'est pas mesurée ; A4 familles ; A5 priorité des preuves futures ; A6 identité du 5e article ; A7 nom du produit dans les preuves.

## C.3 Lot 03 — Segmentation et nouvelles pages
**Diagnostic [F].** Aucune page pour les consultants/experts ni les entreprises ; `/agences` seule couvre un segment ; pas de plan Entreprise ; `/demo-editoriale` vide ; mesure = pages vues seulement ; `/api/contact` sans champ segment.
**Analyse.** Trois univers : Expert (découverte → essai autonome), Studio (démo → expérimentation accompagnée), Business (qualification → pilote).
**Recommandations.** Pages : `/consultants-experts`, `/entreprises`, `/demonstrations`, `/programme-pilote`, `/cas-d-usage` ; `/agences` enrichie ; structure commune en 9 sections ; trois scénarios de démonstration **fictifs préparés, sans génération publique** ; 7 événements de mesure Umami sans CRM ; menu unique « Pour qui ».
**Justification.** Un univers = une page ; une étape de conversion = une page ; démonstrations **étiquetées** « Disponible » ou « Illustration prospective ».
**Livrables.** `docs/lot-03-segmentation/` ; wireframes **produits dans ce rapport** (annexe 2c) car le Lot 03 les avait seulement décrits.
**Dépendances.** Un drapeau par page ; extension de `/api/contact` ; événements Umami ; décisions de preuve (Lot 02) ; pilote (phase 2 G).
**Risques.** Pages minces faute de preuves ; promesse d'un plan Entreprise inexistant ; confusion Studio/Expert/Business ↔ Essentiel/Pro/Agence.
**À arbitrer.** A1 6 ou 4 pages ; A2 URLs ; A3 navigation ; A4 sort de `/demo-editoriale` ; A5 champ segment et événements ; A7 validation de chaque étape de démo.

## C.4 Lot 04 — Stratégie éditoriale, SEO et GEO
**Diagnostic [F/H].** Articles en base : 12 retraçables (titres/résumés d'origine dans `scripts/publish-blog-*.mjs`), 6 non retrouvés ; centrés LinkedIn. SEO du code : canonical, robots, sitemap, redirections de 2 slugs corrects ; auteur = Organization, pas de BreadcrumbList, `alt` vides, pas de section Sources, date de mise à jour non affichée.
**Analyse.** Cartographie de 9 territoires : couverts (Pratiques LinkedIn, Capitalisation, Singularité, Fiabilité), partiels (Stratégie, Performance, Valorisation), absents (Organisation des agences).
**Recommandations.** Conserver les 18 articles et URLs ; retouches ciblées (jamais de réécriture de masse) ; relire en priorité leads/commentaires/scoring/MCP/chiffres ; programme de 9 articles en 3 mois ; backlog SEO/GEO P1–P3 ; aucune promesse de présence dans les moteurs de réponse.
**Livrables.** `docs/lot-04-editorial-seo-geo/` + `scripts/blog-audit-export.mjs` (lecture seule, vérifié par `node --check` uniquement).
**Dépendances.** Export réel des articles ; signature ; réponse LinkedIn ; Lots 01/02 pour les liens.
**Risques.** Élargir le territoire éditorial diluerait l'autorité actuelle ; retouches non validées ; ancien nom « LinkeePost » dans certains textes.
**À arbitrer.** B1–B7 (prompt, export, signature, cadence, validation des retouches, réponse LinkedIn, état des drapeaux).

## C.5 Lot 05 — Cohérence, confiance et conformité
**Diagnostic [F].** Registre de 29 affirmations : 7 inexactes/obsolètes, 9 à reformuler, 3 non démontrées, 10 vérifiées (`01-registre-des-affirmations.md`).
**Analyse.** Écarts bloquants : A1–A4 (fonctions désactivées encore annoncées), A5 (pilote automatique vs « rien n'est publié sans votre action »), A6 (CGU tarifs/annuel), A7 (espaces « À COMPLÉTER » éventuels).
**Recommandations.** Retirer ou conditionner les promesses via `featureEnabled` ; test garde-fou « aucune page ne cite une fonction désactivée » ; relire les textes éditables ; juriste sur CGU/transferts hors UE.
**Livrables.** Registre, écarts à transmettre (produit, sécurité, juridique), rapport Go/No-Go (**NO-GO** campagne/ouverture élargie tant que A1–A4 ouverts).
**Dépendances.** Réponse écrite de LinkedIn (registre de conformité vide) ; état de production.
**Risques.** Atteinte à la confiance et risque de pratique commerciale trompeuse si l'état actuel est en ligne ; régression si on modifie `planFeatures.js` (utilisé aussi par l'application).
**Wireframes.** Sans objet.
**À arbitrer.** Retirer ou « sous réserve » ; autoriser la correction ; juriste ; relecture en ligne.

---
# D. REGISTRE DES PREUVES

Détail complet (protocole, données, version testée, limites) : annexe `lots-sources/lot-02/01-inventaire-des-preuves.md`. Niveaux : **A** résultat publié · **B** mécanisme documenté (code + tests) · **C** documenté en interne · **D** aucune preuve.

## D.1 Inventaire synthétique
| # | Preuve | Publiée | Ce qu'elle établit | Limites principales | Niveau |
|---|---|---|---|---|---|
| P1 | **Test E4** (70 textes, 7 conditions, 10 sujets fictifs, 10 nov. 2026) | Oui (si `SITE_PREUVES`) | Éléments inventés/déformés par post : A 6,5 ; B 2,8 ; D 2,4 ; **C (LinkeePost, aujourd'hui Vercéa) 0,3** ; 126 inventés sur 287 faits relevés | Un classeur qui connaît le dispositif ; règles de comptage choisies par lui ; fiches fictives et complètes ; une génération par cas ; modèles différents A/B vs C/D ; juge et partie ; date | A |
| P2 | Sensibilité d'E4 | Oui | A 5,9 ; B 1,6 ; D 1,9 ; C 0,1 ; écart C–B 2,5 → 1,5 | Les règles écrites à l'avance ne couvrent pas cet écart ; toujours citer P1+P2 | A |
| P3 | Correction contrôle des chiffres (11–12 nov.) | Oui (blog) | 3 points inexacts reconnus et corrigés | Ne mesure pas l'efficacité | A/B |
| P4 | Mécanisme « Chiffres à vérifier » | Oui | Règles fixes documentées ; 5 tests unitaires | **Aucune mesure d'efficacité publiée** ; ne voit ni noms, ni citations, ni études | B |
| P5 | Mesure du contrôle sur E4 (78/112 chiffres signalés, 69,6 %) | **Non** (brouillon) | — | Non relu, un étiqueteur ; **ne pas citer** | C |
| P6 | Mesure du contrôle des consignes (8/8 réelles ; 28/31 synthétiques) | **Non** | — | Auteur = étiqueteur ; **ne pas citer** | C |
| P7 | Contrôle de forme (7 critères, déterministe) | Oui | Même texte, même note | Aucune corrélation avec les résultats ; seuils fixés par nous | B |
| P8 | Évaluation interne du moteur (A vs D : 77,2 vs 73,2/100 ; invention bloquante 13/18 vs 15/18 ; p ≈ 0,63, non significatif) | **Non** | — | Un juge IA, une génération par cas, dérive de notation | C |
| P9 | `/demo-editoriale` | Non | Prototype vide | Aucun exemple authentique | D |
| P10 | Banc d'isolation interclients (2 610 attaques, 0 fuite au banc ; 35 appels d'invites IA, 0 fuite) | Non | Aucune faille détectée dans le périmètre testé | Local, IA simulée, 5 routes non joignables, pas d'intrusion externe | C |

Aucune preuve économique (gain de temps, rentabilité), aucune preuve sur documents réels.

## D.2 Promesse commerciale → justification (16 promesses du Lot 02, plus 6 ajoutées par le Lot 05)
| # | Promesse | Justification technique / expérimentale | Niveau | Décision |
|---|---|---|---|---|
| 1 | Vos sources, vos consignes, votre voix | P8 interne ; P9 inexistante | C | Qualifier (« selon votre profil et vos sources ») |
| 2 | Nombres absents de vos informations signalés | P4 (`lib/figureCheck.js`, `scripts/figure-check.test.mjs`) | B | Publiable, « indicatif » |
| 3 | Écarts à vos consignes explicites signalés | `consigneRules.js`, 20 tests ; P6 non publié | B/C | Publiable, sans taux |
| 4 | Dans notre test, un modèle généraliste invente beaucoup plus que Vercéa | P1, P2 | A | Conserver avec périmètre R1–R4 |
| 5 | Fournir les faits réduit l'invention sans la supprimer | P1 (6,5 → 2,8) | A | Conserver |
| 6–7 | Note de forme reproductible ; ne prédit pas les vues | P7 (`lib/score.js`, `scripts/scoring-page.test.mjs`) | B | Conserver |
| 8 | Un fait n'est gardé que si tous ses nombres figurent dans la source | `factIsGrounded` (`lib/knowledgeText.js`) ; **aucun test trouvé** | B (à vérifier) | Écrire le test avant d'en faire un argument |
| 9 | Rien n'est modifié en silence | Code ; exception pilote automatique | B | **Reformuler** (Lot 05 A5) |
| 10 | Sources utilisées montrées à côté du post | P3 | A/B | Conserver |
| 11 | Recommandations argumentées, copilote | F2, P8 | C | « En test » |
| 12 | Cloisonnement entre clients | P10 ; `lib/agency.js` | C | Publiable comme « test au banc » après relecture |
| 13 | Gain de temps, rentabilité | **Aucune** | D | Ne pas affirmer |
| 14 | Qualité/pertinence stratégique | P8 ; F2 « non couverte » | C/D | Ne pas affirmer |
| 15 | Fonctionne sur de vrais documents | **Aucune** | D | Ne pas affirmer |
| 16 | Aucune promesse de portée/conformité LinkedIn | P7, P1 | — | Règle de marque |
| L5-1 | Hébergement UE (Hetzner DE, Neon Francfort) | `lib/footer-pages.js` ; configuration non vérifiable | B (à confirmer) | Confirmer région |
| L5-2 | Export et suppression de compte ; effacement données LinkedIn | `app/api/account/export`, `app/api/linkedin/delete-data` | B | Publiable |
| L5-3 | Commentateurs effacés en 24/48 h | `lib/leads.js` (`COMMENT_TTL_MS`) | B | Publiable ; incohérent avec l'annonce de leads (A1) |
| L5-4 | 14 jours sans carte | `lib/plans.js` ; checkout sans `trial_period` | B | Publiable ; dépend de `ACCESS_MODE` |
| L5-5 | Prix/quotas | `lib/plans.js` (source unique) | B | Publiable |
| L5-6 | « Illimité » | `plans.js` + astérisque + CGU §4 | B | Ajouter limites techniques |

## D.3 Preuves complémentaires à construire (travaux futurs, **pas des demandes de développement**) [R]
1. Relecture et publication éventuelle de P5/P6 par un second classeur indépendant (sinon rester internes).
2. Test pour `factIsGrounded` et pour chaque durée citée sur `/securite`.
3. Évaluation sur **documents réels** (accord écrit du propriétaire) — comble la promesse 15.
4. Preuve de cloisonnement publiable (P10 relu, voire test externe).
5. **Pilote** (10–20 invités, `pilot-metrics`) : activation, délai de première valeur, validations ; entretiens pour valeur perçue — seule voie vers la promesse 13.
6. Démonstration authentique (jeux d'essai fictifs préparés) : comble P9 sans prétendre prouver.
7. Mise à jour d'E4 : nouveau moteur/modèle, **briefs incomplets** inclus (tension P1/P8).

## D.4 Limites des résultats à ne jamais perdre de vue
E4 ≠ taux d'erreur général ; ne dit rien de l'efficacité du bandeau « Chiffres à vérifier » (non utilisé dans E4) ; fiches complètes et fictives ; décrit LinkeePost au commit `421c37f` ; le moteur en production a pu évoluer (drapeau `EDITORIAL_ENGINE` non confirmé).

---
# E. ARCHITECTURE CIBLE

## E.1 Arborescence complète [R]
```
/                               Accueil (HomeV2 repositionnée)
├─ /produit                     Produit par pôles                  (existant)
│   ├─ /produit/methode         Comment l'outil fonctionne         (existant)
│   └─ /produit/verification    Chiffres à vérifier                (existant)
├─ /scoring                     Contrôle de forme                  (existant)
├─ Pour qui (menu unique)
│   ├─ /consultants-experts     NOUVELLE (Expert)
│   ├─ /agences                 ENRICHIE (Studio)                  (existant)
│   └─ /entreprises             NOUVELLE (Business)
├─ /demonstrations              NOUVELLE
├─ /programme-pilote            NOUVELLE (qualification Business)
├─ /preuves                     Preuves en 4 familles              (existant)
│   └─ /preuves/test-e4         Test E4                            (existant)
├─ /cas-d-usage                 NOUVELLE, ouverte en dernier
├─ /tarifs                      Tarifs                             (existant)
├─ /blog                        Blog                               (existant)
│   └─ /blog/[18 slugs]         inchangés
├─ /a-propos                    À propos                           (existant)
├─ /contact                     Contact (+ champ segment)          (existant)
└─ Pied : /securite /legal (ou /mentions-legales /cgu /confidentialite) /privacy-policy
Historiques : /fonctionnalites, /comment-ca-marche (corriger ou rediriger : G.1)
Techniques/noindex : /beta /demo-editoriale /motion
```
## E.2 Navigation
- **En-tête (aujourd'hui)** `lib/siteNav.js` : Produit (ou Fonctionnalités), Preuves*, Tarifs, Blog, À propos*, Contact (*si ouvert).
- **En-tête (cible) [R]** : Produit · **Pour qui ▾** (Consultants et experts / Agences / Entreprises) · Preuves · Démonstrations · Tarifs · Blog · Contact → **7 entrées au maximum** ; À propos passe au pied de page. Règle conservée : un lien n'existe que si sa page est ouverte.
- **Pied de page (cible)** : colonnes Produit / Pour qui / Ressources (Preuves, Test E4, Blog, Démonstrations, Programme pilote) / Société (À propos, Contact) / Légal.

## E.3 Correspondance avec les URLs existantes
| Existant | Cible | Action |
|---|---|---|
| `/` | `/` | repositionner (Lot 01) |
| `/produit`, `/produit/*` | idem | retouches minimales |
| `/fonctionnalites` | `/produit` | corriger ou redirection 308 (prévue) |
| `/comment-ca-marche` | `/produit/methode` | idem |
| `/agences` | `/agences` | enrichir |
| `/tarifs`, `/preuves*`, `/scoring`, `/a-propos`, `/contact`, `/blog*` | idem | retouches |
| `/beta` | `/programme-pilote` (rôle voisin) | décision D4 |
| `/demo-editoriale` | `/demonstrations` | décision A4 |
| 18 articles | idem | **aucune URL modifiée** |

## E.4 Nouvelles pages — justification
`/consultants-experts` : univers Expert sans page ; `/entreprises` : univers Business sans plan, renvoie au pilote ; `/demonstrations` : montrer sans générer en public ; `/programme-pilote` : conversion Business sans inscription libre ; `/cas-d-usage` : n'ouvrir qu'avec un cas réel autorisé ou un cas clairement fictif. Détail et structure en 9 sections : annexe `lots-sources/lot-03-segmentation/01-pages.md`.

## E.5 Wireframes desktop et mobile (fichiers joints)
- Accueil, Produit, Agences, À propos, Article : `annexes/wireframes-lot01-accueil-produit-agences-apropos-article.html`.
- Méthode, Vérification, Scoring, Preuves, Test E4 : `annexes/wireframes-lot02-methode-verification-scoring-preuves.html`.
- Consultants/experts, Entreprises, Agences enrichie, Démonstrations, Programme pilote, Cas d'usage : `annexes/wireframes-lot03-nouvelles-pages.html` (produit pour ce rapport).
Légende : vert = existant réutilisé ; plein = nouveau ; hachuré = travail futur. À ouvrir dans un navigateur.

## E.6 Parcours de conversion par cible
| Cible | Parcours | CTA primaire | Mesure proposée |
|---|---|---|---|
| **Expert** (indépendant, consultant) | Accueil/segment → Démonstration 1 → Preuves → essai autonome | « Essayer sur vos propres sources » (`JOIN_HREF`) | `cta_segment_click`, `demo_scenario_view`, `trial_start{segment}` |
| **Studio** (agence) | `/agences` → Démonstration 2 → demande de démo → essai accompagné | « Voir l'outil avec vos cas » (`/contact?segment=studio`) | `contact_submit{segment}` |
| **Business** (entreprise) | `/entreprises` → Démonstration 3 → qualification → `/programme-pilote` → invitation nominative | « Demander à participer » | `pilot_request_submit` ; `pilot-metrics` pour la cohorte |
Réalité technique : essai autonome limité par `ACCESS_MODE` ; pilote = invitations (`signupsClosed`). Ni CRM ni agent commercial.

## E.7 Maillage produit / solutions / preuves / ressources
- Accueil → 3 portes segment ; chaque page segment → Produit, Méthode, Vérification, Preuves, Tarifs (Business : pilote), Démonstrations, 1 article lié.
- Chaque promesse → sa page de preuve (matrice D.2).
- `/scoring` ↔ `/produit/verification` ↔ `/preuves/test-e4` (renvois croisés, distinctions de registre).
- Articles → page pilier de leur territoire (Lot 04) ; piliers → 2–3 articles « lectures liées ».
- Aucun lien vers une page fermée.

---
# F. ADÉQUATION MARKETING–PRODUIT

**Réserve [F]** : l'étude marketing (besoins, personas, verbatims) ne m'a pas été transmise. La colonne « besoin » ci-dessous est reconstituée depuis vos briefs (trois univers, neuf territoires éditoriaux, cinq pôles). **À remplacer par l'étude réelle** avant d'en tirer des conclusions.

| Besoin / promesse visée [H] | Capacité actuelle [F] | Expérimental ou désactivé [F] | Écart | Nature de l'écart |
|---|---|---|---|---|
| Valoriser une étude ou une expertise (Expert) | Base de connaissances (documents, liens, notes, dictée), seconde vie, posts à partir des sources, contrôle des chiffres | Entretien vocal (composant présent, usage à confirmer) | Aucune preuve sur documents réels | **Preuve** (pas développement) |
| Faire parler plusieurs experts d'une entreprise (Business) | Comptes individuels, validation par lien, journal d'activité, plafonds de coût, isolation | — | Pas de plan Entreprise, pas de SSO, pas de gouvernance multi-porte-parole centralisée [H : non vérifié dans le code pour ce rapport] | **Offre/produit** : à arbitrer, ne pas promettre |
| Piloter plusieurs clients (Studio) | Agence : 25 clients, 5 utilisateurs, cloisonnement, validation, rapport mensuel | — | Preuve de cloisonnement non publiée | Preuve |
| Stratégie éditoriale en amont (publics, objectifs, messages) | Recommandations de sujets, piliers, équilibrage | Copilote et conseils derrière des drapeaux | **F2 : écart fort** sur les étapes 1 à 5 | Produit (éventuel) ; sinon **ne pas promettre** |
| Fiabilité et vérification | Contrôle des chiffres, des consignes, contrôle de forme ; E4 | P5/P6 non publiés | Efficacité non publiée ; noms et citations non contrôlés | Preuve + limite |
| Singularité de la voix | Profil de rédaction, mémoire, retouches | Moteur B/B2 (interne) | Pas de mesure publique | Preuve |
| Performance de la communication | Statistiques LinkedIn, coach (≥ 8 posts, niveau de confiance) | — | Aucune mesure d'impact business | Hors périmètre actuel |
| Qualification de leads, engagement sur commentaires | — | **Désactivés** (`lead_scoring`, `comment_reply_ai`, `auto_engagement`) | Attente de la réponse écrite de LinkedIn | Conformité |
| Multi-réseaux (Instagram, Facebook) | Code livré (#490) | Soumis à la revue Meta | Non annonçable | Plateforme |
| Gain de temps / rentabilité | — | — | Aucune donnée | Pilote |

**Principe : ces écarts ne sont pas des demandes de développement.** Chacun est classé *preuve*, *conformité*, *plateforme*, *offre à arbitrer* ou *produit éventuel*. Seul l'écart « stratégie amont » pourrait appeler du produit, et seulement après décision de positionnement (G.2).

---
# G. RECOMMANDATIONS CRITIQUES

Ce que je contesterais dans les orientations reçues, avec le statut de chaque point.

## G.1 Séquence : la véracité passe avant le repositionnement [R, fort]
- [F] Les promesses obsolètes sont sur `/fonctionnalites`, `/comment-ca-marche`, `/tarifs` (via `planFeatures.js`).
- [F] `lib/redirections.js` prévoit déjà `/fonctionnalites` → `/produit` et `/comment-ca-marche` → `/produit/methode` (si `SITE_REDIRECTIONS=1` et `SITE_PRODUIT=1`). [H] Si `SITE_REDIRECTIONS` est actif en production, deux des trois écarts disparaissent d'eux-mêmes ; s'il est fermé (état connu fin novembre), ils restent publics.
- [R] Deux options : **(a)** corriger les textes puis redirections plus tard ; **(b)** activer les redirections (si destinations relues) et ne corriger que `/tarifs`. Je préfère (b) si D5 est tranchée : moins de texte à maintenir. À vous de décider [D].
- Le sitemap liste encore `/fonctionnalites` et `/comment-ca-marche` [F] : à traiter avec la redirection.

## G.2 Le territoire « communication éditoriale / intelligence éditoriale » est plus ambitieux que la preuve [R]
- [F] F2 : écart fort en amont ; la valeur prouvée porte sur **la fidélité aux sources et la vérifiabilité**.
- [H] Un positionnement « logiciel de communication éditoriale fondée sur vos sources et vérifiable » serait plus défendable qu'« intelligence éditoriale », et plus différenciant [H : concurrents non comparés ici ; `docs/site/veille-concurrentielle.md` existe, non repris].
- [R] Garder les cinq pôles comme **grille d'organisation du produit**, mais ne **vendre** en premier que Connaissance → Production vérifiée → Pilotage ; le pôle « Intelligence éditoriale » s'affiche avec sa maturité « partielle » (arbitrage A3). [D]

## G.3 Six pages nouvelles : trop, trop tôt [R]
- [F] 0 cas client, 0 démonstration authentique, 0 plan Entreprise, 18 articles centrés LinkedIn, trafic inconnu.
- [R] Phase 1 (4 pages) : enrichir `/agences` ; créer `/entreprises` (renvoyant au pilote, avec section pilote intégrée) ; créer `/consultants-experts` ; créer `/demonstrations` avec **2 scénarios** (consultant, agence). Phase 2 : scénario Business, `/programme-pilote` autonome, `/cas-d-usage` quand un cas réel autorisé existe.
- Le scénario Business repose sur « gouvernance multi-porte-parole » non démontrée ; il serait en grande partie « illustration prospective » : risque de page qui ressemble à du vaporware [H].

## G.4 Segments Expert / Studio / Business vs offres Essentiel / Pro / Agence [R]
Deux vocabulaires non alignés (aucun plan « Business »). Risque de confusion à l'achat. [R] Tableau de correspondance public simple (Expert → Essentiel/Pro ; Studio → Agence ; Business → pilote puis sur devis) ou renommer les segments pour coller aux offres. [D]

## G.5 Élargir le territoire éditorial (Lot 04) : choisir [R]
- [F] 9 territoires en 3 mois = 9 articles : un seul article par territoire ne construit aucune autorité thématique.
- [R] Concentrer 3 mois sur **2 ou 3 territoires** où la preuve existe : **Fiabilité et vérification** (E4, contrôle des chiffres), **Capitalisation des connaissances**, **Organisation des agences** (trou actuel). Les autres plus tard.
- GEO : aucune garantie ; leviers sobres (réponse directe en tête, définitions, auteur, sources, preuves publiques).

## G.6 Mesure : volumes inconnus, conclusions fragiles [R]
[F] Seules les pages vues sont mesurées ; [H] trafic probablement faible. Des taux de conversion par segment seront peu fiables. [R] Poser les événements (Lot 03) mais piloter par **entretiens et cohorte pilote**, sans objectif chiffré avant un mois de données.

## G.7 E4 en vitrine : maîtriser ce qu'il ne couvre pas [F/R]
E4 (0,3 élément inventé par post) est la meilleure preuve, mais elle ne couvre pas les briefs incomplets (P8 : 13/18). [R] Phrase de périmètre sur la page E4 (A2 Lot 02) et programme de réplication (D.3 n°7). Risque principal du site : qu'on lise E4 comme « Vercéa n'invente pas ».

## G.8 Autres contradictions relevées [F]
- Le produit s'appelle Vercéa ; E4 et plusieurs articles parlent de LinkeePost (outil MCP : « LinkeePost »). [R] Mention conservée dans E4 ; relecture du nom dans les articles.
- « Programmation & pilote automatique » est listé sur les trois plans tandis que `/produit/methode` le dit désactivé par défaut. [R] Le dire à l'identique partout.
- L'accueil historique `LegacyHome` reste éditable en base : toute correction de code ne suffit pas.
- La page `/beta` (mailto) et `/contact` (formulaire) ont des rôles voisins : un seul chemin d'invitation serait plus clair.

## G.9 Ce que je n'ai pas contesté
Charte, tarifs, quotas, ton honnête des pages de preuve, règle « un lien n'existe que si la page est ouverte », conservation de toutes les URLs d'articles.

---
# H. PLAN DE RÉALISATION (BACKLOG CONSOLIDÉ)

Complexité : S (< 1 j), M (1–3 j), L (> 3 j). Aucun ne démarre sans validation (colonne « Validation »). Régression : F faible, M moyenne, E élevée (tests source-string sur les pages).

| ID | Action | Pages / fichiers | Dépend de | Critères d'acceptation | Cx | Risque | Validation |
|---|---|---|---|---|---|---|---|
| **P0 — véracité** | | | | | | | |
| H1 | Retirer/conditionner les lignes leads et interactions | `lib/planFeatures.js` (utilisé aussi par `app/app/page.js`) | D1 | `/tarifs` ne cite aucune fonction désactivée ; l'app affiche la même chose | S | M | Vous |
| H2 | Retirer sections Leads/Interactions et méta description, ou activer redirections | `app/fonctionnalites/page.js`, `lib/redirections.js`, `app/sitemap.js` | D5, G.1 | Aucune promesse désactivée ; sitemap cohérent | M | M | Vous |
| H3 | Retirer la phrase « commentez et répondez… suggestions » | `app/comment-ca-marche/page.js` | D5 | idem | S | F | Vous |
| H4 | Reformuler « rien n'est publié sans votre action » | `lib/footer-pages.js` (+ texte en base), `app/produit/*` | — | Exception pilote automatique dite partout | S | F | Vous |
| H5 | Test garde-fou « aucune page publique ne cite une fonction désactivée » | `scripts/*.test.mjs` nouveau | H1–H3 | Le test échoue si on réintroduit la promesse | S | F | Vous |
| H6 | Relire en ligne CGU, confidentialité, mentions, accueil historique ; corriger CGU §6 | administration (base), `lib/footer-pages.js` | export prod, juriste | Aucun « À COMPLÉTER » ; tarifs/annuel exacts | M | F | Juriste |
| **P1 — preuves et positionnement** | | | | | | | |
| H7 | Retouches méthode/vérification/scoring/preuves (Lot 02) | `app/produit/methode`, `app/produit/verification`, `app/scoring`, `app/preuves`, `lib/e4Page.js` | A1–A7 Lot 02, `SITE_PREUVES` | Aucun résultat modifié ; chaque nombre garde son test | M | M | Vous |
| H8 | Test pour `factIsGrounded` et durées de `/securite` | `scripts/` nouveau | — | Tests verts | S | F | — |
| H9 | Repositionnement accueil + Produit (Lot 01) | `components/home/HomeV2.js`, `app/produit/page.js`, `lib/produitPages.js` | H1–H5, D3, A1–A6 Lot 01 | Aucune puce supprimée ; test des 5 secondes ≥ 4/5 | L | E | Vous |
| H10 | Enrichir `/agences` | `app/agences/page.js` | H9 | 9 sections ; CTA « voir l'outil avec vos cas » | M | M | Vous |
| **P2 — segmentation** | | | | | | | |
| H11 | Pages `/consultants-experts`, `/entreprises` (+ drapeaux) | nouvelles pages, `lib/siteNav.js`, `app/sitemap.js` | H9, D4, D6 | Structure 9 sections ; aucune promesse sans niveau A–C | L | M | Vous |
| H12 | `/demonstrations` (2 scénarios) | nouvelle page, contenus fictifs | H11 | Étiquettes Disponible/Prospectif ; aucune génération publique | M | F | Vous |
| H13 | Champ `segment` + événements Umami | `app/contact/ContactForm.js`, `app/api/contact/route.js`, `components/Analytics.js` | H11 | Événements reçus ; DNT/GPC respectés ; registre RGPD à jour | M | M | Vous + juriste |
| H14 | Menu « Pour qui », pied de page | `lib/siteNav.js`, `components/SiteHeader.js`, `SiteFooter.js` | H11 | ≤ 7 entrées ; aucun lien vers page fermée | M | M | Vous |
| H15 | `/programme-pilote`, `/cas-d-usage` | nouvelles pages | pilote lancé, cas autorisé | Cas réel ou fictif étiqueté | M | F | Vous |
| **P3 — éditorial et SEO** | | | | | | | |
| H16 | Exporter et relire les 18 articles | `scripts/blog-audit-export.mjs` | accès prod | Inventaire complété ; promesses leads/commentaires/MCP traitées | S | F | Vous |
| H17 | Retouches ciblées d'articles | base (admin) | H16 | Titre/URL inchangés ; chaque retouche validée | M | F | Vous |
| H18 | Bloc auteur/relecture, dates de mise à jour, `alt`, BreadcrumbList | `app/blog/[slug]/page.js` | D6 | JSON-LD valide ; `alt` non vide | M | M | Vous |
| H19 | Programme de 3 mois (2–3 territoires) | rédaction | H16, G.5 | Auteur nommé, sources, relecture | L | F | Vous |
| H20 | Mesures réelles (Lighthouse, accessibilité, Search Console) | — | production | Rapport chiffré, **sans extrapolation** | S | F | — |

Ordre recommandé : H1–H6 → H7–H8 → H9–H10 → H16–H18 → H11–H14 → H19 → H15.

---
# I. ÉTAT D'AVANCEMENT TECHNIQUE

## I.1 Branches et commits
| Branche | Contenu | Commit(s) | PR |
|---|---|---|---|
| `claude/lot01-repositionnement-179664088925632` | Lot 01 (docs) | `078dabf` | non ouverte |
| `claude/lot02-preuves-17966416243801` | Lot 02 (docs) | `585198c` | non ouverte |
| `claude/lot03-segmentation-1796641916` | Lots 03 et 04 (docs + script d'export) | `ab4a659`, `7683915` | non ouverte |
| `claude/lot05-coherence-1796643101` | Lots 03, 04 et 05 | `dfa847f` (+ ci-dessus) | non ouverte |
| `claude/audit-marketing-site-v1-*` (branche courante) | Ce rapport et ses annexes | voir `git log` | non ouverte |
Base commune : `main` à `50b613d` (PR #493, #494, #495 fusionnées et déployées précédemment).

## I.2 Fichiers modifiés par ces lots
- **Documents uniquement**, dans `docs/lot-01…05` et `docs/audit-marketing-site-v1/`.
- **Un seul fichier hors `docs/`** : `scripts/blog-audit-export.mjs` (nouveau, **lecture seule**, jamais exécuté ; seulement `node --check`).
- **Aucun fichier de l'application, aucun fichier gelé, aucun tarif, aucune navigation modifiés.**

## I.3 Tests
| Test | Résultat |
|---|---|
| Suite complète `node --test scripts/*.test.mjs` (état de la branche Lot 05) | **661 tests : 656 passent, 0 échec** (5 non exécutés/ignorés) |
| `scripts/blog-redirections.test.mjs` | 2 passent, 0 échec |
| `node --check scripts/blog-audit-export.mjs` | syntaxe valide |
| Liens internes : analyse statique des `href` | aucun lien vers une route inexistante |
| Wireframes : chargement dans Chromium (Playwright) | Lot 01 et Lot 03 : sans erreur. **Lot 02 : une erreur JavaScript (apostrophe non échappée) que j'avais livrée ; corrigée dans la copie jointe et sur la branche du Lot 02** ; les trois fichiers se chargent maintenant sans erreur. Contenu visuel non relu image par image. |

## I.4 Non testé
Responsive et accessibilité réels ; Lighthouse/Core Web Vitals ; rendu en production ; état des drapeaux `SITE_*` ; texte réel des 18 articles et des pages éditables ; formulaires en navigateur ; événements Umami (non implémentés) ; exécution de `blog-audit-export.mjs` ; test des cinq secondes (protocole seulement).

## I.5 Déploiement
**Rien n'est déployé** au titre de ces lots. Dernier déploiement : PR #493 et #494 (phase 2), vérifiés par vous (4 contrôles OK). Aucun déploiement sans votre autorisation explicite.

---
# ANNEXES
| Annexe | Fichier |
|---|---|
| 1. Documents sources des lots | `annexes/lots-sources/lot-01/` (3), `lot-02/` (4), `lot-03-segmentation/`, `lot-04-editorial-seo-geo/`, `lot-05-coherence-confiance-conformite/` |
| 2a. Wireframes Lot 01 | `annexes/wireframes-lot01-accueil-produit-agences-apropos-article.html` |
| 2b. Wireframes Lot 02 | `annexes/wireframes-lot02-methode-verification-scoring-preuves.html` |
| 2c. Wireframes Lot 03 | `annexes/wireframes-lot03-nouvelles-pages.html` |
| 3. Registre des affirmations (29) | `annexes/lots-sources/lot-05-coherence-confiance-conformite/01-registre-des-affirmations.md` |
| 4. Inventaire éditorial des articles | `annexes/lots-sources/lot-04-editorial-seo-geo/01-inventaire-editorial.md` |
| 5. Audit SEO/GEO | `annexes/lots-sources/lot-04-editorial-seo-geo/03-audit-seo-geo.md` |
| 6. Inventaire des preuves (P1–P10) | `annexes/lots-sources/lot-02/01-inventaire-des-preuves.md` |

## Références aux fichiers sources du code
`lib/plans.js` (offres) · `lib/planFeatures.js` (comparatif `/tarifs`) · `lib/compliance.js`, `lib/complianceRegistry.js` (fonctions désactivées) · `lib/siteNav.js`, `lib/siteNavServer.js` (navigation et drapeaux) · `lib/redirections.js`, `lib/blogRedirections.js` · `app/sitemap.js`, `app/robots.js` · `app/blog/[slug]/page.js` (métadonnées, JSON-LD) · `lib/figureCheck.js`, `lib/score.js`, `lib/coach.js`, `lib/e4Page.js` · `lib/footer-pages.js` (textes légaux par défaut) · `components/home/HomeV2.js`, `components/home/LegacyHome.js`, `lib/landing.js` · `docs/e4-chiffres/`, `docs/eval-editorial/`, `docs/consignes-mesure/`, `docs/phase2/` · `docs/site/ouverture-des-pages.md`.

## Questions à soumettre à ChatGPT pour challenge
1. Le recentrage « communication vérifiable » est-il plus défendable que « communication éditoriale » face à la preuve disponible ?
2. Quatre pages en phase 1 suffisent-elles à servir les trois univers sans pages minces ?
3. Faut-il activer les redirections plutôt que corriger `/fonctionnalites` ?
4. Le vocabulaire Expert/Studio/Business doit-il suivre les noms d'offres ?
5. 2–3 territoires éditoriaux pendant 3 mois : bon compromis autorité/couverture ?
6. La formulation proposée pour E4 (périmètre) est-elle suffisante pour éviter la sur-lecture ?
