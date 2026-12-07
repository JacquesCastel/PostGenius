# F1 — Documentation du fonctionnement éditorial actuel

Chantier en **lecture seule** : aucun code modifié, aucun moteur ajouté. Sources : lecture du code (`app/api/generate/route.js`, `lib/linkedinRules.js`, `lib/editorial/*`, `lib/advisor*.js`, `lib/campaign.js`, `lib/knowledge.js`, `lib/contexts.js`, `lib/performanceInsights.js`) et des dossiers de mesure déjà présents dans le dépôt (`docs/eval-editorial/`, `docs/demo-editoriale/`).

**Limite générale.** Je n'ai aucune clé `ANTHROPIC_API_KEY` dans cet environnement : je n'ai donc généré **aucun nouveau texte**. Tout ce qui suit sur la qualité des textes vient (a) de la lecture du code et des instructions envoyées au modèle, (b) des mesures internes déjà documentées, dont le niveau de preuve est limité (voir plus bas).

## 1. Les moteurs de génération A, B, B2, B2b

Un seul point d'entrée : `POST /api/generate`. Le moteur est choisi par la variable serveur `EDITORIAL_ENGINE` (absente = moteur A). **Je ne connais pas la valeur en production** (le script de relevé en lecture seule du chantier D le dira). Tous partagent : profil de l'auteur, entreprise choisie, sources, mémoire des posts, voix d'auteur, remarques durables, humeur, langue, règles d'écriture LinkedIn, suppression des tirets cadratins, détection des tics d'IA, contrôle des chiffres après génération.

| | A (défaut) | B | B2 | B2b |
|---|---|---|---|---|
| Rôle donné au modèle | Expert en copywriting qui « maximise l'engagement » | Expert en communication éditoriale : posts « justes », sans inventer les faits | idem B | idem B |
| Règle factuelle | Anti-invention générale (`ANTI_INVENTION_INSTRUCTION`) | « Frontière factuelle » : faits documentés / interprétations / informations manquantes ; en cas de contradiction, n'affirmer aucune des deux versions | B + **rôle de l'auteur** (le profil dit ce que l'auteur croit, pas ce qui s'est passé dans le cas), interdits étendus (engagements futurs, ancienneté, caractère inédit), volet réglementaire | B2 condensée ; l'« inconnu » devient **contraignant** |
| Champs produits en plus du texte | `why` (pourquoi ce post) | `why` + `advisory` | `why` + `analysis` (faits manquants, contradictions, volet réglementaire) + `advisory` piloté par ce classement | `analysis` + **`audit`** (le modèle relit son propre texte) + `advisory` calculé en code |
| Appels au modèle | 1 | 1 | 1 | 1 |
| Mesure interne (18 cas) | 13 textes sur 18 avec une invention, rigueur 2,11/5, score éditorial 77,2/100 | 10/18, rigueur 2,89, 80,9/100 | 11/18, rigueur 2,72, ≈ 78,4/100 ; coût +85 %, durée +69 % | 10/18, rigueur 2,78 ; coût +79 %, durée +87 % |

La route accepte aussi 3 types de publications (simple, carrousel, vidéo), des variantes multiples, un mode « série », la retouche conversationnelle et des modes de génération à partir d'une source.

**Ce que disent les mesures internes (`docs/eval-editorial/`).**
- Le moteur A fait au moins aussi bien que Claude utilisé directement sur la fidélité à la marque (4,89 contre 4,56), et mieux sur les sujets de transformation et de RH ; il n'est pas meilleur sur l'industrie ni sur les cas contradictoires.
- L'invention de faits est le défaut dominant, pour tous les moteurs : 13 textes sur 18 pour A. B réduit le problème de 3 textes ; B2 et B2b n'améliorent pas B de façon mesurable, et coûtent environ 80 % de plus en coût et en durée.
- Le constat décisif (B2b) : **le statut « ready / verify / blocked » ne distingue pas un texte inventé d'un texte propre** (87 % contre 89 % de textes classés « non prêt »). Il suit le type de brief, pas la qualité du texte.
- Les tentatives par prompts plafonnent autour de 10 textes sur 18 : le classement est lucide mais n'engage pas le texte, et l'audit partage l'angle mort de l'auteur.
- **Niveau de preuve : faible.** Un seul évaluateur, qui est un assistant IA ; 18 à 24 textes par version ; dérive de barème mesurée (−3,3 points) ; seconde lecture par un autre assistant IA. Aucune relecture humaine indépendante, aucun test statistique concluant (test des signes p ≈ 0,63 pour A contre D). **Ce sont des repères, pas des preuves.**
- Le dépôt contient aussi la décision de l'équipe : B2 et B2b n'ont pas été retenus, « pas de B2c ».

## 2. Le conseiller éditorial (`EDITORIAL_ADVISOR=1`, mode d'accès réglé par l'administrateur)

Flux **autour** du moteur, sans le modifier (le moteur A n'importe rien du conseiller) :
1. **Analyse du brief avant rédaction** (`/api/advisor/brief`, petit modèle) : seulement si le sujet contient des faits (chiffres, récit). Trois états calculés **en code** : prêt, information manquante (3 questions au plus), bloqué (contradiction factuelle centrale).
2. **« Vérifier mon post »** (`/api/advisor/verify`) : un vérificateur indépendant (protocole v2, modèle plus fort) reçoit le brief, le profil, les sources disponibles et le texte, sans le raisonnement de rédaction. Il classe les passages : étayés par le brief, convictions/interprétations (jamais une alerte), ajouts du rédacteur à valider.
3. **Reformulation prudente** d'un ou de plusieurs passages, toujours proposée, jamais appliquée en silence.
- Persistance des décisions de relecture : `localStorage` du navigateur (empreinte du texte), pas en base.
- Limite documentée : la vérification est un avis, pas une preuve ; « confirmer » signifie « je dispose des éléments », sans source indépendante.

## 3. Connaissances et mémoire

- **Base de connaissances** (`lib/knowledge.js`) : liens, fichiers, textes. L'IA produit un titre, un résumé et des **faits dont chaque chiffre est vérifié dans le texte source**. Sélection des sources utiles à un sujet **par proximité** ; l'auteur peut imposer jusqu'à 8 sources. Cloisonnement : seules les sources de l'entreprise du post et les sources « partagées » sont proposées ; un fait d'une entreprise ne sert jamais à un post écrit pour une autre.
- **Mémoire des posts** (`lib/postMemory.js`) et **exemples de style** (`lib/styleCorpus.js`) : exclus de la base de faits pour ne pas devenir des « preuves ».
- **Datalake éditorial** (`lib/datalakeEngine.js`) : matière déposée par le client (conversation guidée, idées, éléments de langage) qui alimente les recommandations.
- **Remarques durables** : le client peut accepter des consignes proposées par le copilote ; elles sont injectées dans les prompts de génération.
- **Contrôle des chiffres après génération** (`lib/figureCheck.js`) : alerte « chiffres à vérifier » ; un nombre avec unité n'est connu qu'avec la même unité.

## 4. Identité, objectifs, publics, piliers

Entrées de profil (texte libre, longueurs bornées) : titre professionnel, entreprise, activité et proposition de valeur (600 car.), cible (250), marché et positionnement (300), **objectifs de communication** (CSV, 120), ligne éditoriale (500), voix de marque (400), consignes de style, mots-clés classés. Une personne peut avoir jusqu'à 10 « contextes » (entreprises ou sujets personnels) et 30 « temps forts », chacun avec ses sources.
- **Piliers éditoriaux** (`lib/editorial/pillars.js`) : catégories de contenu personnalisables, **classées à la main** par importance ; l'IA peut en proposer de nouveaux. Ce classement sert à rééquilibrer les recommandations ; ce n'est pas une hiérarchie de messages.
- **Objectifs** : un champ libre au niveau du profil, un champ « objectif » par campagne et par recommandation (notoriété, leads, expertise, recrutement). Il n'y a pas de distinction structurée entre objectif commercial et objectif de communication.

## 5. Campagnes

Entité `Campaign` : thème, objectif, contexte enrichi (réponses aux questions de l'IA), **brief structuré importé** d'un document (PDF/Word : voix par compte, règles, ressources, calendrier), humeur, entreprise visée, temps fort. Le plan est une suite de `CampaignPost` ; le client **valide un plan (titre + angle par post)** avant rédaction, puis une **publication pilote** par voix avant la production par lots. Les publications se placent sur les créneaux libres du rythme de publication. Un pilote automatique du planificateur génère et place des posts (`lib/campaign.js`, `planCampaignForUser`) ; la publication autonome depuis le copilote est strictement opt-in (`autoPublishThreshold`, `lib/editorial/autopilot.js`).

## 6. Sélection des angles et recommandations (« Que publier ? »)

`lib/editorial/recommendations.js` : un appel au modèle produit 3 à 6 pistes (sujet, angle, justification en 1-2 phrases, objectif, pilier, audience, type, accroche, appel à l'action, priorité, confiance). Entrées : profil, mots-clés, remarques, datalake, historique récent, répartition par pilier, délai depuis la dernière publication. Règles : ne jamais reprendre un sujet récent, rééquilibrer les piliers. Corrections **en code** : anti-répétition par similarité sémantique (embeddings), saturation des piliers, priorité ajustée par les préférences apprises. Une discussion avec le copilote permet de retravailler une piste ou de laisser une note stratégique (`editorialNote`).

## 7. Apprentissage et données de performance

- **Apprentissage réel = le feedback accepté/ignoré** (`lib/editorial/learning.js`) : lissage bayésien simple par pilier et par type de post. Le code dit explicitement que ce **n'est pas** un modèle d'engagement entraîné sur les statistiques LinkedIn.
- **Mesures de performance** : instantanés J+1 / J+7 des posts (`lib/editorial/performance.js`, `statSnapshots.js`), relevé quotidien des profils personnels, statistiques Instagram/Facebook (chantier multi-réseaux).
- **Utilisation actuelle des mesures** : suggestion de créneau (`cadence.js`, seulement au-delà d'un volume minimum), conseils du coach, et « constats de performance » (`lib/performanceInsights.js`, derrière `PERFORMANCE_INSIGHTS`) : observations et tendances, **jamais une causalité**. Les mesures **n'alimentent pas** encore le classement des recommandations.

## 8. Ce qui n'existe pas (constaté dans le code)
Pas de document de stratégie éditoriale persistant et révisable ; pas d'entité « public » avec attentes, objections, niveau de connaissance ; pas de hiérarchie de messages ; pas de lien structuré entre objectif commercial, objectif de communication et contenu ; pas de bibliothèque de preuves (cas clients, chiffres validés) distincte des sources ; pas de score de pertinence stratégique d'un contenu (le score actuel est une note de **forme** plus 2 à 3 pistes de fond) ; pas de boucle qui relie résultats mesurés et choix d'angles.
