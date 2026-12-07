# Pack de textes pour les contenus éditables (PROPOSITIONS — aucune écriture en base)

À saisir par l'éditeur d'administration après validation. Les 18 URLs sont conservées. Chaque remplacement donne l'article, le passage actuel (extrait) et le texte proposé.

## Articles
**1. « C'est quoi Vercéa ? »** (`c-est-quoi-vercea-…`)
- « il rédige des posts qui vous ressemblent, les programme et les publie — vous ne faites plus que valider » → « il rédige des posts qui vous ressemblent et les programme ; vous relisez et vous validez, puis ils sont publiés à votre créneau ».
- Paragraphe « Vous gardez la main : activez la validation… Ou laissez le pilote automatique gérer de bout en bout. » → « Vous décidez si chaque post attend votre feu vert. Sans validation, les posts programmés partent seuls à leur créneau. Le copilote, lui, ne programme jamais un post de lui-même, sauf si vous activez l'option de publication autonome, désactivée par défaut. »

**5. « Le contrôle de forme… »** (`la-note-du-post-vercea`)
- « [demandez une invitation à la bêta](/beta) » → « [créez votre compte Vercéa](/app) » (à confirmer : accès ouvert en production).

**12. « LinkedIn pour dirigeant de PME… »**
- « Les commentaires de votre page entreprise alimentent une base de leads notés par rapport à votre cible. Rien n'est envoyé à votre place sans votre accord. » → « Vous suivez à la main les contacts qui comptent (statut, notes, export). Vercéa n'écrit à personne à votre place. »

**14. « Publier sans rien inventer… »**
- « et un chiffre repris doit se retrouver dans l'une d'elles » → « et le contrôle des chiffres signale ceux qui sont absents de vos informations (contrôle indicatif, voir notre correction du 16 novembre) ».
- « Un bon outil vous dira aussi ce qui manque : les zones d'ombre… » → « Repérez aussi ce qui manque dans votre base : les chiffres que vous n'avez jamais documentés. » (aucune fonction « zones d'ombre » vérifiée)

**15. « Page entreprise ou profil personnel… »**
- Paragraphe « Vercéa relie ces deux mondes : … alertes de commentaires, et base de leads alimentée automatiquement… » → « Vercéa permet de publier sur le profil et sur la page entreprise (une page incluse dans l'offre Pro, une par client dans l'offre Agence), de répondre aux commentaires reçus sous vos posts publiés depuis l'outil, et de suivre à la main vos contacts. »
- Puce « Être alerté quand quelqu'un commente… » : conseil général, à garder sans rattacher à Vercéa.

**16. « Comment transformer les commentaires LinkedIn en leads… »** — réécrire en article de méthode manuelle (tableau de suivi, réponse publique d'abord), en retirant : « Dans Vercéa, cette note est attribuée par l'IA… », « Vercéa efface les données de profil sous 24 heures… comme l'exigent les règles de LinkedIn », « Vercéa n'écrit à personne… » (garder), et le dernier paragraphe « Dans Vercéa, les personnes qui commentent votre page… » → « Dans Vercéa, vous ajoutez vos contacts à la main : statut, notes, export CSV (toutes les offres). » Titre et URL conservés ; le titre peut devenir « …en pistes commerciales, sans spammer personne » si la décision éditoriale l'accepte.

**2 et 3 (benchmarks)** — « quatre études indépendantes » → « plusieurs études » (trois sources citées) ; résumé « Les chiffres 2026 sont sans appel » → « Les benchmarks 2026 placent les carrousels en tête » ; ajouter le lien manquant « notre article sur les formats » (article 3) dans l'article 4.

**10 (dictée)** — « ce qui est indiqué dans la politique de confidentialité » reste vrai seulement après ajout d'OpenAI (transcription) à la liste des sous-traitants de la Confidentialité.

**Liens internes** — `/fonctionnalites` et `/comment-ca-marche` (8 articles) : ne rien changer avant vérification des redirections réellement actives (script `scripts/site-public-check.sh`, non exécuté par moi).

## Pages en base
**Sécurité** : même reformulation que le code par défaut (puce publication, retrait de « Pour noter un contact… »). Puce « réponses aux commentaires… plafonnées par heure » : vérifier le plafond réel (le code répond 429 « dans une minute »).
**Confidentialité** (à faire valider techniquement puis juridiquement avant saisie) : phrase tronquée « …statistiques de votre profil LinkedIn est en cours. » ; « LinkeePost » ; contact `contact@bywharf.com` ; Stripe en double ; OpenAI (transcription vocale) absent des sous-traitants ; contradiction « nom transmis » / « jamais son nom » ; « clauses contractuelles types » (DPA non signés) ; sauvegardes « 14 jours » (médias seulement).
**CGU** : §3 « inscription libre » cohérent avec `ACCESS_MODE = "open"` ; envisager une clause sur la publication autonome (juriste).
**Mentions légales** : directeur de la publication (personne physique), téléphone de l'hébergeur, graphie de la marque (juriste).
