# F — Inventaire des frictions

Constats tirés du code, sans mesure d'usage. Gravité : élevée / moyenne / faible, selon l'effet probable sur l'activation (jugement à confirmer par les données de G).

## F1. Promesse et contenu qui ne coïncident pas

| # | Friction | Preuve | Gravité |
|---|---|---|---|
| F1 | L'aperçu annonce « Voix et analyse : cible, anciens posts, **documents** », mais l'étape voix n'a **pas** de dépôt de document | `PARCOURS_ETAPES` l.181 vs étape `voice` | élevée (le capital documentaire est le cœur de la promesse) |
| F2 | L'aperçu annonce un premier post « tapé **ou dicté** » ; le premier post n'a pas de dictée | `PARCOURS_ETAPES` l.183 ; `OnboardingFirstPost` sans micro | moyenne |
| F3 | « Où publier » vient avant le premier post : la connexion LinkedIn est vue avant la première valeur | ordre `ONBOARDING_STEPS` | moyenne |
| F4 | « Vos sources » et « Votre rythme » existent dans le profil mais pas dans l'assistant ; la première génération s'appuie donc sur un profil sans sources | `PROFILE_STAGES` | élevée |

## F2. Reliquats « leads » (parcours désactivés)

| # | Friction | Preuve |
|---|---|---|
| F5 | « Qu'est-ce qu'un bon lead pour vous ? » (étape 3) | `data-testid="wizard-leadicp"` |
| F6 | « Un bon lead pour vous » au récapitulatif | `OnboardingRecap` |
| F7 | Titre court d'étape « Cible et contacts » | `ONBOARDING_STEPS` l.14177 |
| F8 | Texte « suivre à la main les contacts qui… » dans la carte page entreprise | `PublishWhereStep` |

Le scoring est désactivé en production (`lead_scoring`) : ces textes ne sont corrigés ni par #497 ni par #498 à #500 (le corpus des PR n'a visé que les écrans du profil, du tableau Contacts et des textes d'aide). À corriger par une PR distincte si l'on veut une promesse sans « lead ».

## F3. Friction de parcours

| # | Friction | Preuve | Gravité |
|---|---|---|---|
| F9 | Étape 1 : « expertise » obligatoire alors qu'elle est souvent déjà demandée à l'inscription ; sinon champ libre sans aide | `canNext` | moyenne |
| F10 | Étape 2 bloquante tant que le site n'est pas confirmé ou que la saisie manuelle n'est pas choisie | `canNext` | moyenne |
| F11 | Reprise : étape en `sessionStorage` seulement ; fermeture de l'onglet = retour à l'étape 1 ou 2 (selon les champs remplis) | `setStep` | moyenne |
| F12 | Le bouton « Passer la configuration » marque l'onboarding **terminé** : on ne revient plus à l'assistant, seulement au profil | `save(true)` | moyenne |
| F13 | Aucune étape sans clavier : tout est saisi (champs et textareas), pas de dictée ni d'échange conversationnel dans l'assistant | D | élevée pour l'objectif conversationnel |
| F14 | L'import d'anciens posts exige une case de consentement et un fichier ou un collage : usage peu fréquent pour un nouvel arrivant | `ImportPostsPanel` | moyenne |
| F15 | Premier post généré sans source documentaire : aucune source n'a pu être ajoutée avant (voir F1, F4), donc la génération s'appuie sur le seul profil (la chaîne « source → connaissance mobilisée » n'a rien à montrer) | absence d'étape sources dans `ONBOARDING_STEPS` | élevée |
| F16 | Recap : la phrase « rien n'est publié sans votre validation » est exacte pour le défaut `requireValidation: true` mais l'utilisateur peut le désactiver plus tard | `OnboardingRecap`, champ `requireValidation` | faible |
| F17 | Page entreprise facultative mais proposée avant le premier post, avec un libellé de plan ; peut créer de l'hésitation pour un Essentiel | `PublishWhereStep` | faible |

## F4. Agence

| # | Friction | Preuve |
|---|---|---|
| F18 | Deux créations de client possibles (`guided` vrai ou faux) : sans `guided`, le client est « rempli » sans qu'aucune étape ne soit passée | `POST /api/agency/clients` |
| F19 | La personne (expertise, voix individuelle) vient en dernier : la voix du client est celle de l'entreprise, ce qui limite l'idée de « capital éditorial de l'expert » | `ONBOARDING_CLIENT_STEPS` |
| F20 | Le client ne se connecte jamais : aucune expérience d'activation côté client, tout passe par l'agence | e-mail `managed.postgenius.internal` |

## F5. Structure et dette technique

| # | Friction |
|---|---|
| F21 | Composant unique très volumineux ; ajouter, retirer ou réordonner des étapes touche états, validations et rendu en même temps |
| F22 | Deux listes d'étapes (assistant et `PROFILE_STAGES`) reliées par `stageId` ; risque de divergence de libellés (déjà observé : « leads ») |
| F23 | Les tests sont des tests de chaînes de source (`scripts/*.test.mjs`), pas de parcours : une régression visuelle n'est pas détectée |
