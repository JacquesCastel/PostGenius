# Lot J — Dossier pour la relecture juridique

Destinataire : conseil juridique de Wharf SARL. Établi le 2026-12-07 à partir des textes en ligne (export de production du 2026-12-07) et du code de l'application. **Aucun texte de ce dossier n'est publié** : tout reste à valider. Le Lot F (corrections factuelles) est déjà en ligne ; il a retiré des pages Sécurité et des articles les promesses de fonctions désactivées.
Convention : « Fait vérifié » = constaté dans le code (référence donnée) ; « Fait à justifier » = ne peut être établi que par un document ou un réglage externe ; « Question » = appréciation juridique demandée.

## 0. Contexte factuel utile au conseil
- Éditeur : Wharf SARL (RCS Paris 513572883). Service SaaS d'aide à la rédaction et à la publication de posts LinkedIn. Clients professionnels (indépendants, entreprises, agences).
- Hébergement : serveur Hetzner (Allemagne) ; base de données Neon (région UE, Francfort).
- Fournisseurs d'IA hors UE : Anthropic (textes), OpenAI (images et transcription de la voix). E-mails transactionnels : Brevo. Paiement : Stripe. Statistiques d'audience des pages publiques : Umami (sans cookie, respect de Do Not Track).
- Fonctions **désactivées** par défaut faute de validation de conformité aux conditions de LinkedIn : qualification de prospects par IA (nom, poste, commentaire de tiers envoyés à un modèle), suggestion de réponses aux commentaires par IA, engagement sur des publications de tiers. Elles ne s'activent que par une validation documentée au registre **et** un réglage serveur. Ces fonctions ne sont donc plus décrites comme actives dans les pages publiques.
- Publication autonome (« pilote automatique ») : option **désactivée par défaut**, activée par l'utilisateur avec un seuil de confiance ; neutralisée sur les comptes clients d'agence.
- Suppression de compte en libre-service : immédiate et définitive (compte, données en cascade, fichiers, abonnement Stripe résilié), registre de consommation IA anonymisé.

## 1. Politique de confidentialité (`page-confidentialite`)

### 1.1 Corrections matérielles proposées (le conseil valide la rédaction)
| # | Section | Texte actuel (extrait) | Proposition | Statut |
|---|---|---|---|---|
| C1 | Responsable de traitement | « contact : contact@bywharf.com » | « contact : contact@vercea.app » (décision de Wharf) | Fait : adresse utilisée dans les autres pages |
| C2 | Données collectées | « …statistiques de votre profil LinkedIn est en cours. » | « …statistiques de votre profil LinkedIn. » | Coquille |
| C3 | Données collectées | Deux phrases décrivant l'envoi du commentaire (sans nom) pour une suggestion de réponse, et du nom, poste et commentaire pour la notation d'un lead | **Suppression** tant que ces fonctions sont désactivées ; à rétablir à une réactivation validée | Fait vérifié : fonctions coupées (`lib/compliance.js`, registre vide) ; supprime aussi la contradiction avec la page Sécurité (« jamais son nom ») |
| C4 | Sous-traitants | « OpenAI (génération d'images, Hors UE : États-Unis) » ; Stripe cité deux fois ; Umami au milieu | « OpenAI (génération d'images et transcription de la voix, États-Unis) » ; un seul Stripe ; ordre : Hetzner, Neon, Anthropic, OpenAI, LinkedIn, Brevo, Stripe, Umami | Fait vérifié : transcription par OpenAI (`lib/voice.js`) |
| C5 | Durées | « …conservées par LinkeePost… » | « …conservées par Vercéa… » | Ancien nom |
| C6 | Données reçues de LinkedIn | Texte décrivant les alertes, l'écran Leads, la conservation 24 h / 48 h et « la note calculée » | Reformuler pour l'état actuel (voir 1.3) | Question Q3 |

### 1.2 Points soumis à décision juridique
- **Q1 — Transferts hors UE.** Le texte affirme que les transferts vers Anthropic et OpenAI « sont encadrés par les clauses contractuelles types de la Commission européenne ». *Fait à justifier :* les DPA et le mécanisme de transfert (SCC ou certification au cadre UE–États-Unis) ne sont pas documentés à ce jour. Deux rédactions possibles, à choisir selon les pièces :
  - **Option A (si DPA/SCC signés)** : « Anthropic et OpenAI sont situés hors de l'Union européenne (États-Unis). Les transferts de données vers ces prestataires sont encadrés par des garanties appropriées au sens de l'article 46 du RGPD (clauses contractuelles types de la Commission européenne) ; une copie des garanties est disponible sur demande. »
  - **Option B (sinon)** : « Anthropic et OpenAI sont situés hors de l'Union européenne (États-Unis). Les contenus ne leur sont transmis que pour produire vos textes et vos images ; le détail des garanties applicables est disponible sur demande à contact@vercea.app. » (et mise en conformité contractuelle à engager).
- **Q2 — Sauvegardes.** Texte actuel : « Les données supprimées peuvent subsister jusqu'à 14 jours dans nos sauvegardes. » *Faits :* le script de sauvegarde conserve 14 archives (`backup-data.sh`, `KEEP=14`) ; la page Sécurité précise que ces 14 archives concernent les médias ; la base est sauvegardée par Neon dont la rétention n'est **pas** documentée. *À justifier :* rétention réelle de la base (plan Neon). Proposition tant que non justifié : « Les données supprimées peuvent subsister dans nos sauvegardes pendant une durée limitée, au plus [N] jours. » avec N confirmé par la pièce.
- **Q3 — Données reçues de LinkedIn.** Les durées 24 h (profil) et 48 h (commentaire, lead) sont **dans le code** (`lib/leadsText.js`, `lib/leads.js`, purge planifiée). La capture automatique des commentateurs est aujourd'hui coupée. Proposition : « Vercéa peut afficher, dans l'application, les commentaires reçus sous vos publications afin que vous puissiez y répondre. Lorsque des données de profil de commentateurs sont traitées, elles ne sont conservées que 24 heures (nom, poste) et 48 heures (commentaire), puis effacées automatiquement. Les contacts que vous saisissez vous-même restent à votre disposition jusqu'à leur suppression. » *Question :* l'engagement « comme l'exigent les règles de LinkedIn » est retiré du texte public ; le conseil confirme-t-il qu'il n'y a pas lieu de le reprendre ?
- **Q4 — Instagram (Meta).** *Relevé de production du 2026-12-07 :* Instagram est **configuré** (variables d'application, de secret et d'adresse de retour définies) ; Facebook n'est **pas** configuré (aucune variable : la connexion est impossible, la table existe mais est inutilisée). Aucun compte Instagram connecté et aucun post publié sur Instagram à ce jour (comptage : 0 et 0). La fonction est néanmoins ouverte à tout utilisateur. *Faits vérifiés dans le code :* données stockées : identifiant du compte, nom d'utilisateur, nom, photo de profil, jeton d'accès chiffré (AES-256-GCM), date d'expiration (≈ 60 jours) ; droits demandés à Meta : lecture de base et publication de contenu ; déconnexion et retrait d'autorisation côté Instagram suppriment le compte ; la suppression du compte Vercéa supprime le tout en cascade. Le bouton « Supprimer mes données LinkedIn » **ne couvre pas** Instagram. *Questions :* (a) faut-il citer Meta comme destinataire (hors UE) dans les sous-traitants ? (b) description à ajouter, proposée : « Si vous connectez un compte Instagram professionnel, Vercéa conserve son identifiant, son nom d'utilisateur, sa photo de profil et un jeton d'accès chiffré (environ 60 jours), uniquement pour publier vos posts à votre demande. Ces données sont supprimées à la déconnexion du compte, au retrait de l'autorisation dans Instagram ou à la suppression de votre compte Vercéa. Les contenus publiés sont transmis à Meta. » (c) accepter que la suppression en un clic reste limitée à LinkedIn (la page doit alors le dire clairement) ou faire évoluer le bouton (décision produit, hors Lot J) ? Facebook : ne rien écrire tant que la connexion n'est pas configurée.
- **Q5 — Journal de consommation IA.** Les appels IA sont journalisés (volumes, coûts) et anonymisés à la suppression du compte ; conservation jusqu'à 400 jours (`lib/aiLedger.js`). Ce traitement n'est pas décrit : à ajouter (finalité : suivi de consommation et sécurité financière ; base : intérêt légitime ; durée 400 jours) ? *Fait vérifié.*
- **Q6 — Analyses d'audience.** « Conservées 13 mois au plus » : la durée dépend de la configuration d'Umami (non dans le code). *À justifier.*
- **Q7 — Durée « 30 jours après la clôture ».** Pratique réelle : la suppression en libre-service est **immédiate**. Le délai de 30 jours est donc un plafond. *Fait vérifié* (`app/api/account/route.js`). Aucune tâche automatique n'efface un compte inactif ou expiré (voir CGU §3).
- **Q8 — Assistants connectés (MCP).** La transmission d'informations à l'éditeur de l'assistant « selon ses propres conditions » : rôle de responsable de traitement distinct à confirmer.

## 2. Conditions générales (`page-cgu`)
| # | Article | Constat | Fait | Proposition / question |
|---|---|---|---|---|
| G1 | §10 et nouveau | Aucune clause sur la publication autonome | Vérifié : option opt-in avec seuil de confiance, désactivée par défaut | **Clause proposée** : « L'option de publication autonome, désactivée par défaut, programme automatiquement les posts dont l'indice de confiance atteint le seuil que vous avez fixé. Vous restez seul responsable des contenus publiés ; vous pouvez désactiver l'option à tout moment. Elle n'est pas disponible sur les comptes clients gérés par une agence. » Question : l'agence reste-t-elle responsable vis-à-vis de ses clients ? |
| G2 | §9 | « Pendant 7 jours à compter de l'échec, l'accès est maintenu… » | **À justifier** : le code tolère l'état `past_due` tant que Stripe le maintient ; aucune constante de 7 jours n'a été trouvée. La durée dépend des réglages de relance de Stripe | Si 7 jours ne peut être justifié, reformuler : « l'accès est maintenu pendant la durée des relances de paiement, puis suspendu » |
| G3 | §3 | « Vos contenus sont conservés 30 jours après la fin de l'essai… » | Aucune tâche d'effacement n'a été trouvée : les contenus sont en pratique conservés tant que le compte existe | Maintenir la promesse (« conservés au moins 30 jours ») ou décrire la pratique réelle |
| G4 | §5 | « La facturation annuelle correspond à neuf mois du prix mensuel » | Vérifié : `ANNUAL_MONTHS = 9` | Aucun changement |
| G5 | §13 | Suppression « dans un délai de 30 jours après la clôture » | Vérifié : suppression en libre-service immédiate (voir Q7) | Aucun changement nécessaire ; la formule reste un plafond |
| G6 | §11 | Usage « automatisé hors des fonctionnalités prévues… contraire aux conditions de LinkedIn » | — | Question : articulation avec l'option d'autonomie (G1) |
| G7 | §1 / §10 | « publication via l'API officielle de LinkedIn » | Vérifié | Aucun changement |

## 3. Mentions légales (`page-mentions-legales`)
| # | Point | Constat | Proposition |
|---|---|---|---|
| M1 | « Directeur de la publication : Wharf » | Une société ne peut en principe être directeur de la publication (personne physique, représentant légal) | **Décision de Wharf : laissé « Wharf » pour l'instant.** Le conseil confirme si c'est acceptable ou impose le nom du gérant |
| M2 | Hébergeur Hetzner | Pas de numéro de téléphone | À ajouter si exigé (le conseil le précise) ; le numéro est à fournir par Wharf (non reproduit ici, non vérifié) |
| M3 | Hébergeur de la base (Neon Inc.) | Adresse et contact non indiqués | À compléter si exigé |
| M4 | Graphie de la marque | « Vercea » sans accent dans les mentions ; « Vercéa » ailleurs | Décision de Wharf (marque déposée ?) : fournir la graphie officielle |
| M5 | Données personnelles | Renvoi à la politique de confidentialité | Aucun changement |

## 4. Textes de remplacement prêts à saisir (après validation)
Seules les sections modifiées de la Confidentialité sont données ; les autres sont inchangées.

**Responsable de traitement** : « Wharf, 122 rue Amelot - 75011 Paris. Contact : contact@vercea.app »

**Données collectées** : « Données de compte (email, nom, mot de passe chiffré), profil de rédaction (contexte métier, préférences), contenus créés (posts, campagnes, images générées), jetons d'accès LinkedIn (chiffrés en base, révocables à tout moment), sources de veille, données de consommation du service, et — si vous le connectez — statistiques de votre profil LinkedIn. Les commentaires de membres LinkedIn reçus sur vos publications sont affichés dans l'application et conservés au plus 48 heures (voir la rubrique « Données reçues de LinkedIn »). Si vous arrivez par un lien de campagne, le nom du canal et de la campagne (par exemple « linkedin / lancement ») est conservé avec votre compte pour mesurer l'efficacité de nos actions. »

**Sous-traitants** : « Hetzner (hébergement, Allemagne), Neon (base de données, UE), Anthropic (génération de texte, États-Unis), OpenAI (génération d'images et transcription de la voix, États-Unis), LinkedIn (publication via API officielle), Meta (publication Instagram, si vous connectez un compte, États-Unis), Brevo (emails transactionnels), Stripe (paiement des abonnements), Umami (statistiques d'audience anonymes sur les pages publiques). Les contenus transmis aux services d'IA le sont uniquement pour produire vos posts. [Phrase sur les transferts : Option A ou B de Q1.] »

**Durées de conservation** : « Les données sont conservées pendant la durée de vie du compte, puis supprimées dans un délai de 30 jours après sa clôture. Les jetons LinkedIn expirent automatiquement (≈60 jours) et sont supprimés à la déconnexion du compte LinkedIn. Vous pouvez supprimer à tout moment les données LinkedIn conservées par Vercéa (menu Connexions, bouton « Supprimer mes données LinkedIn ») : cela déconnecte LinkedIn et efface les jetons, les statistiques de posts, l'historique d'interactions et les personnes taguées. [Phrase sur les sauvegardes : Q2.] »

**Données reçues de LinkedIn** : texte de Q3.

## 5. Pièces à joindre pour le conseil
1. Contrats ou conditions de traitement (DPA) d'Anthropic, OpenAI, Neon, Hetzner, Brevo, Stripe, Umami, avec date d'acceptation et mécanisme de transfert.
2. Plan Neon souscrit et rétention de la base (capture de la console).
3. Réglage des relances de paiement Stripe (durée avant échec définitif).
4. Extrait Kbis (représentant légal) ; décision sur la graphie de la marque et sur le directeur de la publication.
5. Relevé de production du 2026-12-07 : `COMPLIANCE_FEATURES` absent (les trois fonctions à risque sont coupées) ; Facebook non configuré ; Instagram configuré, 0 compte connecté, 0 post publié.
6. Copies des textes actuels : `docs/phase3-p0/contenus-avant/page-*.json`.

## 6. Procédure de saisie après validation
Sauvegarde ; saisie page par page dans l'éditeur d'administration (une section à la fois) ; vérification du rendu public ; retour arrière par le texte « avant » ou la sauvegarde SQL. Aucun marqueur du type « À COMPLÉTER » ne doit rester dans le texte saisi : le code bloque l'ouverture de la page si un tel marqueur est détecté (`lib/siteInstitutionnel.js`, `legalOuvert`).
