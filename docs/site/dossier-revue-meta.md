# Dossier de revue d'application Meta (Instagram)

*Préparé le 12 décembre 2026. Ce dossier prépare la soumission ; il ne la fait pas : la soumission, la vérification de l'entreprise et toute action dans le tableau de bord Meta restent à faire par Jacques (gérant de Wharf SARL).*

**Limites à lire d'abord.** Je n'ai pas accès au compte Meta for Developers de Vercéa : j'ignore l'état de l'application (mode développement ou live, demande déjà lancée ou non, vérification de l'entreprise faite ou non). Meta modifie souvent ses écrans, ses exigences et ses libellés : relire la documentation officielle « App Review » et « Instagram API with Instagram Login » avant de soumettre. Ce qui suit décrit ce que **le code de Vercéa fait réellement** au 12 décembre 2026 ; chaque phrase de justification est à confronter à ce que montrera la vidéo.

## 1. Ce que Vercéa fait avec Instagram (vérifié dans le code)

- **Connexion** : « Business Login for Instagram » (`app/api/instagram/auth`, `app/api/instagram/callback`). L'utilisateur connecte **son propre** compte Instagram professionnel (Business ou Creator). Le jeton d'accès est stocké chiffré.
- **Publication** : l'utilisateur rédige son post dans Vercéa, le relit, puis choisit lui-même « Publier dans la minute » ou une date. À l'heure choisie, Vercéa publie par l'API (création du conteneur média, puis publication) : **post image, réel (vidéo), story (image ou vidéo)**. Rien n'est publié sans une action explicite de l'utilisateur (programmation ou publication).
- **Statistiques** : Vercéa lit les mesures des posts **que lui-même a publiés** (portée, vues, enregistrements, partages, « j'aime », commentaires) pour les afficher dans l'écran Résultats et le rapport mensuel de l'utilisateur.
- **Retrait de l'application** : l'URL de désautorisation (`/api/instagram/deauthorize`) vérifie la signature de Meta, puis supprime le lien avec le compte Instagram.
- **Suppression du compte** : en libre-service dans l'application (confirmation par mot de passe), avec suppression en cascade des données.
- **Ce que Vercéa ne fait pas** : aucun envoi de message privé, aucune lecture ni réponse aux commentaires de tiers, aucune récupération de données de personnes tierces, aucune publicité, aucune revente de données.

## 2. Permissions à demander

| Permission | À demander ? | Usage dans Vercéa |
|---|---|---|
| `instagram_business_basic` | Oui (déjà demandée dans le code) | Identifier le compte connecté (nom d'utilisateur, photo) et lire les champs de base des médias publiés. |
| `instagram_business_content_publish` | Oui (déjà demandée dans le code) | Publier les posts, réels et stories créés et programmés par l'utilisateur. |
| `instagram_business_manage_insights` | **À décider : actuellement absente du code** | Lire la portée, les vues, les enregistrements et les partages des médias publiés par l'utilisateur. |

**Point d'attention important.** Le relevé des statistiques (`lib/networkStats.js`) lit les « insights » des médias. À ma connaissance, cette lecture exige la permission `instagram_business_manage_insights`, que la connexion actuelle ne demande pas (`scope` = `instagram_business_basic,instagram_business_content_publish` dans `app/api/instagram/auth/route.js`). Sans elle, les statistiques Instagram resteraient probablement vides (la lecture est tolérante et ne signale pas d'erreur). Deux options :
1. **Demander la permission** (recommandé si vous voulez les statistiques Instagram) : il faudra ajouter `instagram_business_manage_insights` au `scope` du code (petite modification, dans une PR séparée), et les utilisateurs déjà connectés devront se reconnecter une fois ; la vidéo de démonstration devra montrer les statistiques.
2. **Ne pas la demander** : retirer les statistiques Instagram des écrans pour ne pas promettre ce qui ne fonctionne pas.

Ne demander que les permissions réellement utilisées : Meta refuse les demandes trop larges.

## 3. Textes de justification (à coller, en anglais)

**instagram_business_basic**
> Vercéa is a writing and scheduling tool for professionals. After the user connects their own Instagram professional account, we use this permission to display the connected account (username and profile picture) in the Connections screen, to link every post the user publishes through Vercéa to that account, and to read basic fields of the media that Vercéa itself published. We only access the account of the user who logged in.

**instagram_business_content_publish**
> Users write a caption in Vercéa, add an image or a vertical video, review the post, and then explicitly choose to publish it now or schedule it for a date and time they pick. At that time, Vercéa publishes the content to the user's own Instagram professional account through the Content Publishing API as a feed post, a Reel or a Story. Nothing is published without the user's explicit action. Without this permission, the core feature of the product (publishing the content the user prepared) cannot work.

**instagram_business_manage_insights** *(seulement si vous la demandez)*
> After publishing, Vercéa reads the insights (reach, views, saves, shares) of the media that the user published through Vercéa, only for the connected user's own account, and displays them in the Results screen and in the user's monthly report, so the user can see what worked. We do not read insights of other accounts, and we do not use this data for advertising or share it with third parties.

## 4. Scénario de la vidéo de démonstration (une vidéo par permission, ou une seule avec chapitres)

Meta demande de montrer **de bout en bout** le parcours d'un utilisateur réel. Compte à utiliser : un compte Instagram professionnel de test, avec un rôle de testeur sur l'application. Enregistrer l'écran en 1080p, interface en anglais si possible (sinon sous-titres anglais), sans voix off obligatoire mais des sous-titres clairs.

1. **Connexion** (instagram_business_basic) : ouvrir Vercéa, aller dans « Connexions », cliquer sur « Connecter Instagram », montrer l'écran de consentement de Meta avec les permissions demandées, accepter, revenir dans Vercéa et montrer le compte connecté (nom d'utilisateur et photo).
2. **Création du contenu** : « Écrire » → « Réel / Story » (ou Instagram) → importer une vidéo verticale, rédiger la légende, montrer l'aperçu.
3. **Publication** (instagram_business_content_publish) : cliquer sur « Publier dans la minute » (ou programmer), montrer le message de confirmation, puis ouvrir Instagram (application ou web) et montrer que le réel est bien publié sur le compte. Répéter brièvement pour une story et pour un post image.
4. **Statistiques** (instagram_business_manage_insights, si demandée) : ouvrir l'écran « Résultats » et montrer les chiffres du post publié (portée, vues, enregistrements, partages).
5. **Contrôle de l'utilisateur** : montrer comment déconnecter Instagram (« Connexions »), et la suppression du compte (« Profil » → supprimer mon compte).

Conseils : montrer l'URL du site dans la barre d'adresse (vercea.app), ne rien accélérer, ne pas montrer de données personnelles réelles de tiers.

## 5. Éléments à renseigner dans le tableau de bord Meta

| Champ | Valeur |
|---|---|
| URL de la politique de confidentialité | `https://vercea.app/confidentialite` |
| Conditions d'utilisation | `https://vercea.app/cgu` |
| URL de rappel de désautorisation | `https://vercea.app/api/instagram/deauthorize` |
| URL de redirection OAuth | celle de la variable `INSTAGRAM_REDIRECT_URI` (callback `/api/instagram/callback`) |
| Suppression des données | **à fournir** : une URL d'instructions de suppression des données (voir ci-dessous) |
| Catégorie de l'application | Outils professionnels / Business and pages (à choisir dans la liste de Meta) |
| Compte de test | un utilisateur Vercéa de test avec accès à toutes les fonctions, identifiants à transmettre dans le champ prévu (jamais dans un fichier du dépôt) |

## 6. Ce qui manque avant de soumettre

À corriger ou à confirmer **avant** de déposer la demande (par ordre d'importance) :

1. **Politique de confidentialité** : la liste des sous-traitants du texte actuel (`lib/footer-pages.js`) cite LinkedIn mais **pas Instagram ni Meta**. À ajouter : « Meta (Instagram) : publication et statistiques, via l'API officielle », avec les données traitées, la finalité, la durée de conservation et la façon de retirer l'accès. Le texte public peut aussi être modifié depuis l'administration du site, à vérifier.
2. **URL de suppression des données** : Meta exige une URL de rappel de suppression de données **ou** une page d'instructions. Il existe une suppression de compte en libre-service et un rappel de désautorisation, mais je n'ai pas trouvé de page publique dédiée expliquant, pour Instagram, comment retirer l'accès et supprimer ses données (un équivalent de `app/api/linkedin/delete-data` n'existe que pour LinkedIn). À créer : une page courte (ou une section de la politique de confidentialité) avec les étapes : 1. retirer Vercéa dans les réglages Instagram (Applications et sites web), 2. se déconnecter dans « Connexions », 3. supprimer son compte dans Vercéa ou écrire à l'adresse de contact. Texte proposé en annexe.
3. **Permission `instagram_business_manage_insights`** : décider (voir section 2) et, si oui, corriger le `scope`.
4. **Vérification de l'entreprise (Business Verification)** : probablement exigée pour l'accès avancé. Documents habituels : extrait Kbis de Wharf SARL, justificatif d'adresse ou facture au nom de la société, et site web au nom de l'entreprise (mentions légales cohérentes avec le Kbis). Vérifier que les mentions légales de `vercea.app` indiquent bien Wharf SARL.
5. **Compte de test et mode live** : prévoir un compte Instagram professionnel de test relié à une page Facebook si Meta le demande, et basculer l'application en mode live après approbation.
6. **Variables d'environnement de production** : `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` et `INSTAGRAM_REDIRECT_URI` doivent correspondre à l'application soumise.
7. **Réels et stories** : tester avec un vrai compte avant la vidéo : l'ensemble a été validé par des appels simulés, pas par Instagram.

## 7. Annexe : texte proposé pour la suppression des données

> **Supprimer les données liées à votre compte Instagram dans Vercéa.**
> 1. Pour retirer l'accès de Vercéa à votre compte Instagram : dans Instagram, ouvrez Paramètres > Applications et sites web (ou « Autorisations de l'application »), puis retirez Vercéa. Vercéa supprime alors automatiquement le lien avec votre compte.
> 2. Pour déconnecter Instagram depuis Vercéa : ouvrez « Connexions », puis « Déconnecter Instagram ».
> 3. Pour supprimer toutes vos données (compte, posts, statistiques) : dans Vercéa, supprimez votre compte depuis votre profil ; la suppression est définitive. Vous pouvez aussi écrire à l'adresse de contact indiquée dans les mentions légales : nous répondons sous 30 jours.

## 8. Plan d'action proposé

1. Décider pour `instagram_business_manage_insights` (section 2).
2. Corriger la politique de confidentialité et créer la page de suppression des données (section 6, points 1 et 2). Je peux le faire dans une PR.
3. Lancer la vérification de l'entreprise dans Meta Business (délai variable, à anticiper).
4. Enregistrer la vidéo (section 4) avec un compte de test.
5. Soumettre la demande, puis suivre les retours de Meta (un refus est fréquent au premier passage : il précise le motif).
