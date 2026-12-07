# G — Instrumentation actuelle et données manquantes

Je n'ai aucun accès à la base de production : ce document dit **ce que le code mesure**, pas les valeurs. Aucun taux d'activation n'est avancé.

## G1. Ce qui est mesuré aujourd'hui

| Événement demandé | Mesuré ? | Comment (source dans le code) | Limite |
|---|---|---|---|
| Inscription | Oui | `User.createdAt` ; origine : `User.signupSource`, `signupCampaign` (utm_source, utm_campaign, ref, via `lib/attribution.js`) ; `lib/funnel.js` étape `signup` | pas de mesure avant l'inscription côté application ; audience du site mesurée à part (modèle d'audience du site : pages publiques seulement, empreinte quotidienne) |
| Onboarding terminé | Oui | `User.onboardedAt` ; `funnel.js` étape `onboarded` | « terminé » inclut « Passer la configuration » : ne distingue pas parcours complet et abandon déguisé |
| Étape atteinte dans l'assistant | **Non** | seule l'étape courante est en `sessionStorage` (client) | aucune trace serveur par étape |
| Premier contexte | Partiel | `Context` créé (`createdAt`) ; `User.createdAt` du compte | pas d'événement dédié |
| Première source de connaissance | Partiel | `KnowledgeSource.createdAt` | pas d'événement ; pas de lien à l'activation |
| Première recommandation retenue | Partiel | `EditorialRecommendation` (statut) ; `recoTrace` consigne la suppression d'un brouillon issu d'une reco (`reco_draft_deleted`) | pas d'événement « retenue » unifié (à vérifier) |
| Premier contenu produit | Oui | `funnel.js` étape `drafted` (`drafts.some`) ; `pilotMetrics` : `activated` = au moins un post créé | un brouillon d'assistant compte : le premier post de l'onboarding gonfle l'activation |
| Premier contenu validé / programmé / publié | Oui | `funnel.js` `published` (`status: publié`) ; `pilotMetrics` « validations » = programmé ou publié | « validation » = programmation/publication, pas la validation éditoriale du communicant en tant qu'étape distincte |
| Enrichissement des connaissances | Partiel | `KnowledgeSource` ; `lib/accountFacts.js` | pas d'événement horodaté d'enrichissement après l'activation |
| Retour J+1 | Non | pas d'indicateur J+1 | à instrumenter |
| Retour J+7 / J+14 | Oui | `pilotMetrics` : `retentionD7`, `retentionD14` (au moins un jour actif ≥ 7 / 14 jours après l'inscription) à partir des `ActivityEvent` `active` | mesurable seulement une fois le délai écoulé ; la production des événements `active` n'a pas été retrouvée dans le code lu (à vérifier) |
| Connexion à LinkedIn | Oui | `funnel.js` `linkedin` (`LinkedInAccount.personToken`) | ne distingue pas « profil » et « page » |
| Second espace client d'agence | Partiel | `User` avec `agencyId` (compte client) ; `lib/agency.js` | pas d'événement « deuxième client créé » ni de délai |
| Passage payant | Oui | `funnel.js` `paying` (`subscriptionStatus: active`) | |
| E-mails d'accueil d1, d3, d7 | Oui (envoi) | `sendOnce` clé `onboarding:<step>` | envoi mesuré, pas l'ouverture ni le clic (à vérifier) |
| Connexions et usage | Oui | `ActivityEvent.kind` : `login`, `active`, `coach`, `repurpose`, `mcp`, `assistant_connected`, `reco_draft_deleted` | |

Entonnoir existant (`computeFunnel`) : Inscrits → Onboarding terminé → LinkedIn connecté → Premier post créé → Premier post publié → Abonné payant. Exclut admins et comptes gérés par une agence.

## G2. Données manquantes pour l'activation voulue

Ces mesures n'existent pas aujourd'hui ; elles supposent une instrumentation future, à décider après la conception métier :

- trace serveur par étape de l'assistant (entrée, sortie, abandon, saut) ;
- distinction parcours complet / « Passer la configuration » ;
- premier document ou première source ajoutés **avant** la première génération ;
- chaîne affichée au communicant (source mobilisée, angle, justification) : aucune trace de consultation ;
- première recommandation retenue comme événement ;
- retour J+1 ;
- délai inscription → premier contenu validé ;
- agence : délai création client → premier contenu ; création du deuxième client.

## G3. Réserve de mesure

L'« activation » actuelle des métriques pilote est le **premier post créé** (`pilotMetrics`). Le brief demande une activation plus large (chaîne source → connaissance → angle → contenu → validation). La définition n'est donc pas encore alignée avec le code ; c'est une décision de conception (ChatGPT) avant toute instrumentation.
