# Pack définitif des corrections de contenus (base de données)

Statut : PROPOSITION. **Aucune écriture en base sans autorisation.** À appliquer dans la même fenêtre de déploiement que la PR P0 (voir §0).
Source du « texte actuel » : export du 2026-12-07 11:58 UTC (production). Copies intégrales avant modification : `docs/phase3-p0/contenus-avant/` (4 pages : empreinte SHA-256 identique à celle de l'export ; 18 articles : texte extrait du collage, empreinte non recoupée → la référence de retour arrière reste l'export original sur le serveur et un `pg_dump`, à conserver jusqu'à la fin de la fenêtre).

## 0. Fenêtre de déploiement coordonnée (réduire l'incohérence publique)
Chronologie cible : 30 à 45 minutes, un opérateur, un jour calme.
1. T-1 h : `pg_dump` + conservation de l'export. Relire ce pack, préparer les textes dans un éditeur (copier-coller prêts).
2. T0 : fusion + déploiement de la PR P0 (code). Contrôle rapide : accueil, `/fonctionnalites`, `/tarifs`.
3. T0 + 5 min : saisie du **Lot F** (corrections factuelles) : Sécurité d'abord, puis articles.
4. T0 + 30 min : `scripts/site-public-check.sh https://vercea.app`.
5. Le **Lot J** (validation juridique) est saisi seulement après accord écrit ; en attendant, ces pages gardent leur texte actuel, avec la contradiction repérée (E3) neutralisée par le Lot F sur la Sécurité.
Pourquoi le code d'abord : le code retire les promesses ; les contenus ne doivent jamais être corrigés avant, sinon on annoncerait un état que l'application n'a pas encore.
Retour arrière général : restaurer le texte « avant » du contenu concerné (éditeur d'administration) ; code : voir la PR.

**Lot F** = corrections factuelles immédiates (alignement sur ce que fait l'application ; aucune formulation juridique nouvelle).
**Lot J** = formulations soumises à validation juridique ou à confirmation de fait.

---

## LOT F — corrections factuelles immédiates

### F1. Article « C'est quoi Vercéa ? » — `c-est-quoi-vercea-l-outil-qui-pilote-votre-presence-linkedin` (modifié 2026-12-01)
Dépendance technique : P0 déployé (le copilote ne programme jamais seul ; l'autopilot est opt-in, désactivé par défaut). Validation juridique : non. Retour arrière : restaurer `contenus-avant/c-est-quoi-vercea-…md`.

| | Texte |
|---|---|
| **Actuel (a)** | « il rédige des posts qui vous ressemblent, les programme et les publie — vous ne faites plus que valider. » |
| **Remplacement (a)** | « il rédige des posts qui vous ressemblent et les programme ; vous relisez et vous validez, puis ils sont publiés à votre créneau. » |
| **Actuel (b)** | « Vous gardez la main : activez la validation, et chaque post attend votre feu vert avant de partir. Ou laissez le pilote automatique gérer de bout en bout. » |
| **Remplacement (b)** | « Vous décidez si chaque post attend votre feu vert. Sans validation, les posts programmés partent seuls à leur créneau. Le copilote, lui, ne programme jamais un post de lui-même, sauf si vous activez l'option de publication autonome, désactivée par défaut. » |
| **Justification** | Les deux phrases se contredisaient (« ne faites plus que valider » vs « pilote automatique ») ; l'autopilot est opt-in, avec seuil de confiance, et neutralisé sur les comptes clients d'agence (`lib/editorial/autopilot.js`, `app/api/profile/route.js`). |

### F2. Article « Le contrôle de forme… » — `la-note-du-post-vercea`
Dépendance : aucune technique ; confirmer que l'accès en production est ouvert (`ACCESS_MODE = "open"`, constante du code). Juridique : non.
| | Texte |
|---|---|
| **Actuel** | « Pour l'essayer sur vos propres posts, [demandez une invitation à la bêta](/beta). » |
| **Remplacement** | « Pour l'essayer sur vos propres posts, [créez votre compte Vercéa](/app) : 14 jours d'essai gratuit, sans carte bancaire. » |
| **Justification** | Parcours bêta périmé ; les articles voisins disent déjà « créez votre compte ». |

### F3. Article « LinkedIn pour dirigeant de PME… » — `linkedin-pour-dirigeant-de-pme-une-routine-de-30-minutes-par-semaine`
Dépendance : P0. Juridique : non.
| **Actuel** | « Les commentaires de votre page entreprise alimentent une base de leads notés par rapport à votre cible. Rien n'est envoyé à votre place sans votre accord. » |
|---|---|
| **Remplacement** | « Vous suivez à la main les contacts qui comptent (statut, notes, export). Vercéa n'écrit à personne à votre place. » |
| **Justification** | Alimentation automatique et notation IA désactivées (`lead_scoring`). |

### F4. Article « Publier sur LinkedIn sans rien inventer » — `publier-sur-linkedin-sans-rien-inventer-appuyer-ses-posts-sur-ses-propres-faits`
Dépendance : aucune. Juridique : non.
| **Actuel (a)** | « Dans Vercéa, chaque post indique les sources qu'il a utilisées, et un chiffre repris doit se retrouver dans l'une d'elles. » |
|---|---|
| **Remplacement (a)** | « Dans Vercéa, chaque post indique les sources qu'il a utilisées, et le contrôle des chiffres signale ceux qui ne figurent dans aucune d'elles (contrôle indicatif, voir [notre correction](/blog/correction-ce-que-fait-reellement-le-controle-des-chiffres-de-vercea)). » |
| **Actuel (b)** | « Un bon outil vous dira aussi **ce qui manque** : les zones d'ombre de votre base, les chiffres que vous n'avez jamais documentés. » |
| **Remplacement (b)** | « Repérez aussi **ce qui manque** dans votre base : les chiffres que vous n'avez jamais documentés. » |
| **Justification** | (a) reprend la formulation que l'article de correction du 16/11 reconnaît inexacte ; (b) aucune fonction « zones d'ombre » n'a été trouvée dans le code. Vérifier le chemin d'URL du blog avant saisie (le lien ci-dessus suit le slug existant). |

### F5. Article « Page entreprise ou profil personnel… » — `page-entreprise-ou-profil-personnel-linkedin-lequel-animer-et-comment-faire-les`
Dépendance : P0. Juridique : non.
| **Actuel** | « [Vercéa](/fonctionnalites) relie ces deux mondes : publication sur le profil **et** sur la page entreprise, alertes de commentaires, et base de leads alimentée automatiquement à partir des commentaires de la page (une page incluse dans l'offre Pro, une par client dans l'offre Agence). » |
|---|---|
| **Remplacement** | « [Vercéa](/fonctionnalites) permet de publier sur le profil **et** sur la page entreprise (une page incluse dans l'offre Pro, une par client dans l'offre Agence), de répondre aux commentaires reçus sous vos posts publiés depuis l'outil, et de suivre à la main vos contacts. » |
| **Justification** | Alertes et alimentation automatique non actives ; la réponse manuelle est vérifiée (`app/api/linkedin/comments/route.js`). La puce de conseil « être alerté quand quelqu'un commente » reste un conseil général : ne pas la rattacher à Vercéa. |

### F6. Article « Commentaires → leads » — `comment-transformer-les-commentaires-linkedin-en-leads-sans-spammer-personne`
Dépendance : P0. Juridique : non pour les remplacements ci-dessous (ils retirent des affirmations ; aucune nouvelle). URL conservée.
| # | Actuel | Remplacement |
|---|---|---|
| a | « Dans Vercéa, cette note est attribuée par l'IA à partir de la description de votre client idéal, avec une courte justification que vous pouvez contester. Vous gardez la décision. » | « Vous gardez la décision : la note est la vôtre, et vous pouvez la réviser à tout moment. » |
| b | « **Collecter les données sans limite.** Les informations issues de LinkedIn sont encadrées : Vercéa efface les données de profil sous 24 heures et celles des commentaires sous 48 heures, comme l'exigent les règles de LinkedIn. Gardez la même sobriété dans vos propres outils. » | « **Collecter les données sans limite.** Les informations issues de LinkedIn sont encadrées par les conditions de la plateforme : ne conservez que ce dont vous avez besoin, et pas plus longtemps que nécessaire. » |
| c | « Dans [Vercéa](/fonctionnalites), les personnes qui commentent votre page entreprise arrivent directement dans une base de leads (offres Pro et Agence), avec leur commentaire, leur note et ces statuts ; l'ajout manuel est possible sur toutes les offres. » | « Dans [Vercéa](/fonctionnalites), vous ajoutez vos contacts à la main, avec ces statuts, des notes et un export CSV (toutes les offres). » |
| d | Résumé : « …Comment repérer les bons profils, les noter par rapport à votre cible et agir avec tact. » | « …Comment repérer les bons profils, suivre vos contacts et agir avec tact. » |
| e | Texte « Étape 1 : décrire votre client idéal… le principe du **matching** : chaque personne qui commente est comparée à cette description » | Conserver (méthode manuelle) ; remplacer « Plus la description est nette, plus la comparaison est fiable. C'est le principe du **matching**… » par « Plus la description est nette, plus votre tri est fiable. » |
**Justification** : la fonction de note automatique et de collecte est coupée (`lead_scoring`, `lib/leads.js:39`), et « comme l'exigent les règles de LinkedIn » est une affirmation juridique non documentée. Le titre peut rester (décision éditoriale séparée).

### F7. Articles « horaires » et « carrousel » — `quand-publier-sur-linkedin-les-meilleurs-jours-et-horaires-donnees-2026` et `carrousel-video-texte-quel-format-linkedin-engage-le-plus-en-2026`
Dépendance : aucune. Juridique : non. Vérifier dans l'article que trois sources seulement sont citées.
| Article | Actuel | Remplacement |
|---|---|---|
| horaires | « la fenêtre la plus fiable d'après quatre études indépendantes couvrant plus de 8 millions de posts et 2 milliards d'interactions » | « la fenêtre la plus fiable d'après plusieurs études couvrant plus de 8 millions de posts et 2 milliards d'interactions » |
| carrousel (résumé) | « Les chiffres 2026 sont sans appel : les carrousels (documents) dominent l'engagement… » | « Les benchmarks 2026 placent les carrousels (documents) en tête de l'engagement… » |
**Justification** : « quatre » ne correspond pas aux sources citées ; « sans appel » surévalue des benchmarks tiers. Lien manquant « notre article sur les formats » dans `taux-d-engagement-linkedin-benchmarks-2026-et-comment-le-calculer` : ajouter le lien vers l'article carrousel (P1, facultatif).

### F8. Page Sécurité — `SiteContent` clé `page-securite` (modifiée 2026-11-27)
Dépendance : P0 (même formulation que les défauts du code). Juridique : non pour les remplacements ci-dessous (retraits et alignement). Retour arrière : `contenus-avant/page-securite.json` (empreinte identique à l'export : 0171c16a…).
| # | Actuel | Remplacement |
|---|---|---|
| a | « • Rien n'est publié sans une action de votre part, y compris quand vous utilisez un assistant IA connecté. » | « • Vous décidez de ce qui part : validation avant publication, programmation à vos créneaux, et une option de publication autonome du copilote, désactivée par défaut. Un assistant IA connecté ne peut ni programmer ni publier. » |
| b | « • Pour noter un contact, seuls son poste, son entreprise et le texte du commentaire sont envoyés à notre fournisseur d'IA, jamais son nom. » | (supprimer la puce) |
| c | « • Les réponses aux commentaires sont envoyées sur votre clic, jamais automatiquement, et plafonnées par heure pour protéger votre compte. » | « • Les réponses aux commentaires reçus sous vos posts publiés depuis Vercéa sont rédigées et envoyées par vous, sur votre clic, jamais automatiquement. » |
| d | Puce commentateurs « leur nom et leur poste ne sont conservés que 24 heures, leur commentaire 48 heures, puis effacés automatiquement avec la note calculée à partir d'eux » | Conserver (règle de purge, toujours vraie) ; confirmé dans le code : `PROFILE_TTL_MS` = 24 h (`lib/leadsText.js`) |
**Justification** : (a) l'autopilot opt-in existe ; (b) la fonction est coupée et la phrase contredit la Confidentialité (« nom transmis ») ; (c) le plafond « par heure » n'est pas vérifié (le code répond 429 « dans une minute »). Les autres puces vérifiées (bcrypt, AES-256-GCM, cookie 30 j, réinitialisation 1 h, MCP, support 2 h) sont conservées telles quelles.

---

## LOT J — soumis à validation juridique ou à confirmation de fait

### J1. Confidentialité — clé `page-confidentialite` (modifiée 2026-12-01). Retour arrière : `contenus-avant/page-confidentialite.json` (empreinte d4b150d0…)
Dépendance : P0 pour les points 2–3. Validation : **juriste** avant saisie ; relecture technique par moi pour l'alignement.
| # | Section | Actuel (extrait) | Remplacement proposé | Justification / validation |
|---|---|---|---|---|
| 1 | Responsable de traitement | « contact : contact@bywharf.com » | « contact : contact@vercea.app » | Les autres pages utilisent `contact@vercea.app`. **Décision Jacques** : l'adresse de contact RGPD officielle. |
| 2 | Données collectées | « …statistiques de votre profil LinkedIn est en cours. » | « …statistiques de votre profil LinkedIn. » | Phrase tronquée (factuel). |
| 3 | Données collectées | « Lorsque vous demandez une suggestion de réponse, seul le texte du commentaire… Pour la notation d'un lead (écran Leads), le nom, le poste et le commentaire du commentateur sont transmis… (Anthropic)… » | Supprimer ces deux phrases tant que les fonctions sont coupées ; les rétablir à la réactivation validée. | Fonctions désactivées ; contradiction E3 avec la Sécurité. |
| 4 | Sous-traitants | « OpenAI (génération d'images, Hors UE : États-Unis)… Stripe… Umami… Stripe (paiement des abonnements). » | « OpenAI (génération d'images et transcription de la voix, États-Unis)… » ; supprimer le doublon Stripe ; ordre : Brevo, Stripe, Umami. | Transcription par OpenAI vérifiée (`lib/voice.js`) ; renvoi de l'article « voix ». |
| 5 | Sous-traitants | « …encadrés par les clauses contractuelles types de la Commission européenne. » | **Ne maintenir que si** les DPA/SCC sont signés (justificatifs) ; sinon : « …sont soumis à des garanties appropriées au sens du RGPD ; le détail est fourni sur demande. » | Chantier DPA ouvert côté Wharf. **Juridique obligatoire.** |
| 6 | Durées | « Vous pouvez supprimer… les données LinkedIn conservées par LinkeePost… » | « …conservées par Vercéa… » | Ancien nom (factuel). |
| 7 | Durées | « Les données supprimées peuvent subsister jusqu'à 14 jours dans nos sauvegardes. » | À fixer d'après la politique de sauvegarde réelle (D8 : base chez Neon, 14 archives = médias). | **Fait + juridique.** |
| 8 | Données reçues de LinkedIn | « …peut les présenter dans l'application (alertes, écran Leads)… 24 heures… la note calculée… » | Reformuler pour un état sans collecte automatique : « Vercéa peut afficher les commentaires reçus sous vos posts publiés depuis l'outil afin que vous y répondiez… » ; conserver les durées seulement si confirmées dans le code. | **Juridique**, car clauses de conformité LinkedIn. |

### J2. Conditions générales — clé `page-cgu` (modifiée 2026-11-30). Retour arrière : `contenus-avant/page-cgu.json` (b26fb9ad…)
| # | Sujet | Proposition | Validation |
|---|---|---|---|
| 1 | Publication autonome (option opt-in) | Ajouter une clause : « L'option de publication autonome, désactivée par défaut, programme les posts dont l'indice de confiance atteint le seuil que vous avez fixé ; vous restez responsable des contenus publiés et pouvez la désactiver à tout moment. » | **Juriste** |
| 2 | §3 « inscription libre » | Conforme à `ACCESS_MODE = "open"` : aucune modification | non |

### J3. Mentions légales — clé `page-mentions-legales` (modifiée 2026-11-26). Retour arrière : `contenus-avant/page-mentions-legales.json` (141a2b9f…)
| # | Actuel | Proposition | Validation |
|---|---|---|---|
| 1 | « Directeur de la publication : Wharf » | Nom du représentant légal (personne physique) | **Jacques + juriste** |
| 2 | « hébergé par Hetzner… » sans téléphone | Ajouter le téléphone de l'hébergeur si exigé | **juriste** |
| 3 | « Vercea est édité par Wharf… » | Graphie de la marque « Vercéa » ? | **Jacques** (décision de marque) |

### J4. Autres articles à traiter après le Lot F
- `ecrire-ses-posts-linkedin-a-la-voix-…` : la phrase renvoyant à la politique de confidentialité n'est vraie qu'après J1-4 (OpenAI transcription listé). Ne rien modifier si J1 est saisi dans la même fenêtre.
- Liens internes `/fonctionnalites` et `/comment-ca-marche` (8 articles) : ne rien changer avant le relevé des redirections réelles (D8).
- Article E4 : confirmer que le dépôt public cité est accessible, sinon remplacer le lien.

---

## Procédure de saisie (par contenu)
1. Ouvrir l'éditeur d'administration du contenu, copier l'ancien texte dans un fichier daté (en plus de `contenus-avant/`).
2. Remplacer exactement l'extrait « Actuel » par « Remplacement » (une correction à la fois).
3. Prévisualiser la page publique ; vérifier URL, titre et liens inchangés.
4. Cocher la ligne dans le journal de fenêtre (heure, opérateur).

## Retour arrière
- Par contenu : coller le texte de `contenus-avant/<identifiant>` dans l'éditeur et vérifier l'affichage public.
- Général : restauration depuis le `pg_dump` pris à T-1 h (tables `Article` et `SiteContent` seulement, ligne par ligne).
- Après retour arrière d'un contenu, rien dans le code ne dépend de lui : aucune cascade.
