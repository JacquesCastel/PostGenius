# A — Inventaire de l'onboarding actuel

Références de code : `app/app/page.js` (composants `OnboardingWizard` ~l.14465, `OnboardingRecap` ~l.14417, `OnboardingFirstPost` ~l.13976, `PublishWhereStep`, `ClientPageStep`, `ONBOARDING_STEPS` l.14173, `ONBOARDING_CLIENT_STEPS` l.14183, `PROFILE_STAGES` l.17678, `PARCOURS_ETAPES` l.178).

## 1. Point d'entrée et condition de déclenchement

| Élément | Constat | Statut |
|---|---|---|
| Inscription | `POST /api/auth/register` : e-mail, mot de passe, nom (facultatif), plan (essentiel/pro/agence, défaut `pro`), invitation, équipe, attribution (utm_source/utm_campaign/ref). Essai de **14 jours**, aucune carte demandée. E-mail de vérification envoyé si requis. | OP |
| Déclenchement du parcours | Porte dans `app/app/page.js` ~l.22047 : `!profile?.onboardedAt && !user.isSuperAdmin && !agencyHome && !impersonating?.support`. Tant que `onboardedAt` est nul, l'application affiche l'assistant plein écran. | OP |
| Fin du parcours | `PUT /api/profile` avec `onboarded: true` → `onboardedAt = now()`. Aucune autre condition (on peut « passer la configuration »). | OP |
| Reprise | L'étape courante est conservée dans `sessionStorage` (`lp-wizard-step-self` ou `lp-wizard-step-<clientId>`). Le profil est enregistré à chaque « Continuer ». Voir F (limite : reprise sur autre appareil/onglet). | OP (partiel) |
| Départ intelligent | Si nom **et** expertise sont déjà renseignés (cas de l'inscription), le parcours démarre à l'étape 2 ; si LinkedIn vient d'être connecté, il reprend à « Où publier ». | OP |

## 2. Parcours individuel (Expert) : 6 étapes, 5 pastilles

Pastilles affichées : Vous · Vos sites · Voix et analyse (cible + voix regroupées) · Où publier · Premier post.

| # | `kind` | Titre à l'écran | Obligatoire pour continuer | Facultatif |
|---|---|---|---|---|
| 1 | `identity` | « Bienvenue ! Qui êtes-vous ? » | **nom ET expertise** | titre/fonction (headline), thème du premier post (`themes`) |
| 2 | `company` | « Vos sites internet et votre entreprise » | **description de l'activité** ET (un premier site lu et confirmé OU saisie manuelle « Je n'ai pas de site ») | sites supplémentaires (créent des contextes `activity`), nom d'entreprise, positionnement, marché, objectifs de communication |
| 3 | `lead` | « Qui voulez-vous atteindre ? » | rien (`canNext` vrai) | cible (`targetAudience`), « bon lead » (`leadIcp`, facultatif explicite) |
| 4 | `voice` | « Votre façon d'écrire » | rien | import d'anciens posts (fichier ou collé, avec case de consentement), consignes d'écriture (`styleNotes`), thématiques favorites, ton (liste `TONES`, défaut « Professionnel »), langue des posts |
| 5 | `where` | « Où voulez-vous publier ? » | rien | connexion du profil LinkedIn (OAuth), connexion d'une page entreprise (réservée Pro/Agence ; l'Essentiel voit « 1 page incluse en offre Pro ») |
| 6 | `firstpost` | « Votre premier post » | rien | thème libre → génération → relecture → remarques → enregistrement en brouillon ; « Passer cette étape » possible |

Écran de fin : `OnboardingRecap` (« Votre compte est prêt. »), récapitulatif des réponses (Vous, Votre entreprise, Votre activité, Votre cible, **« Un bon lead pour vous »**, Vos thématiques, Votre voix, LinkedIn), encadré d'essai (« Aucune carte bancaire n'est demandée, et rien n'est publié sans votre validation. »), bouton « Ouvrir mon tableau de bord ».

Sortie de secours permanente (sauf étape premier post) : lien « Passer la configuration (modifiable ensuite dans « Profil ») » qui enregistre et marque l'onboarding terminé.

Colonne latérale (écrans larges) : `ParcoursApercu` avec les 5 étapes de `PARCOURS_ETAPES` (« Trois questions », « Vos sites internet », « Voix et analyse », « Où publier », « Votre premier post »).

## 3. Parcours Agence (par client géré) : 6 étapes

Création du client : `POST /api/agency/clients` (propriétaire de l'agence uniquement ; plafond `MAX_AGENCY_CLIENTS` = 25). Champs : nom d'entreprise (requis), e-mail (sinon généré en `…@managed.postgenius.internal`, le client ne se connecte jamais), site, titre, description, cible, ton, thèmes, notes de style, équipiers affectés. Mot de passe aléatoire inutilisable. Plan forcé à `agence`. Si `guided: true` : `onboardedAt = null` et l'assistant est joué dans l'espace du client ; sinon le profil est réputé rempli.

| # | `kind` | Titre | Particularités |
|---|---|---|---|
| 1 | `company` | « Son entreprise » | nom d'entreprise obligatoire ; analyse du site lancée automatiquement si le site est connu et l'activité vide |
| 2 | `lead` | « Qui veut-il atteindre ? » | même contenu, 3e personne |
| 3 | `voice` | « Sa façon d'écrire » | même contenu |
| 4 | `page` | « Sa page LinkedIn » | `ClientPageStep` : l'agence connecte la page (identifiants détenus par l'agence) ou plus tard |
| 5 | `firstpost` | « Son premier post » | même composant |
| 6 | `person` | « Y a-t-il une personne à gérer ? » | non / oui + nom de la personne |

Bandeau de rappel : « Vous configurez le compte de … » avec retour « ← Mes clients ». L'agence affiche aussi des rappels « Configuration à terminer » (~l.15312, 15382, 15874). L'expertise (personne) n'est pas demandée pour un client : « celle d'une personne ».

## 4. Intitulés et textes figés dans le parcours

Voir B (wireframes) pour les textes à l'écran. Reliquats à signaler (cf. F) : « Qu'est-ce qu'un bon lead pour vous ? » (étape 3, libellé et `data-testid="wizard-leadicp"`), « Un bon lead pour vous » (récapitulatif), le titre d'étape « Cible et contacts » (`short`), la phrase d'étape « Où publier » évoquant « suivre à la main les contacts ».

## 5. Réponses aux 18 points demandés

| # | Point | Constat | Statut |
|---|---|---|---|
| 1 | Étapes actuelles | §2 (individuel), §3 (Agence) | OP |
| 2 | Écrans, formulations, composants | §2, B, D | OP |
| 3 | Données obligatoires vs facultatives | §2 : seuls nom, expertise (étape 1) et activité + site confirmé/manuel (étape 2) bloquent. Tout le reste est facultatif ou passable | OP |
| 4 | Conditions de passage | `canNext` (l.14637) ; `save(false)` enregistre le profil puis avance | OP |
| 5 | Dépendances à l'abonnement | Aucune pendant l'assistant (essai 14 j, pas de carte). Seule la page entreprise est signalée « offre Pro ». `checkAccess` n'est exigé que si `STRIPE_SECRET_KEY` est défini. Quotas du plan : voir D | OP |
| 6 | Gestion profils et contextes | Un profil (`User` : champs profil) + des contextes `Context` (`kind: activity`, créés à l'étape 2 pour les sites supplémentaires via `POST /api/contexts`). Pas de sélecteur de contexte pendant l'assistant | OP |
| 7 | Création d'espace client | Hors assistant Expert ; côté Agence : `POST /api/agency/clients`, puis assistant `forClient` | OP |
| 8 | Acquisition documentaire | **Absente de l'assistant.** Le texte de l'aperçu promet « anciens posts, documents » mais l'étape voix n'offre que l'import d'anciens posts. Les documents (PDF/Word, 8 Mo max) s'ajoutent après l'onboarding via `POST /api/knowledge/upload` | OP hors assistant ; ABS dans l'assistant |
| 9 | Acquisition conversationnelle et vocale | Dans l'assistant : **aucune** (champs de formulaire). Hors assistant : dictée `POST /api/transcribe` (quota minutes du plan), interview guidée `POST /api/transcribe/interview` (3 questions), chat `POST /api/knowledge/engine/chat`, `POST /api/editorial/chat` | OP hors assistant ; ABS dans l'assistant. Le premier post n'a pas de dictée alors que `PARCOURS_ETAPES` annonce « tapée ou dictée » |
| 10 | Exploitation des connaissances | Base `KnowledgeSource` (liens, notes, PDF/Word) avec analyse, recherche sémantique (`knowledgeSemantic`), suggestions, brief, mémoire. Mobilisée à la génération (`generationContext`, `generationSource`). Hors assistant | OP |
| 11 | Configuration des identités d'écriture | Ton, langue, `styleNotes`, import de posts (`StylePost`), éléments de langage (`LanguageElement`, `LanguageProposal`), consignes (`/api/consignes`), remarques (`/api/remarks`) | OP (assistant : ton, langue, styleNotes, import) |
| 12 | Audiences, objectifs, piliers | Audience : `targetAudience` (étape 3) ; objectifs : `commGoals` (étape 2, pré-rempli par l'analyse du site) ; piliers : `EditorialPillar` (`/api/editorial/pillars`) **hors assistant** | OP hors assistant pour les piliers |
| 13 | Connexion aux réseaux sociaux | Étape 5, facultative ; LinkedIn en OAuth (profil, page entreprise) ; Instagram configuré en production, Facebook non configuré (pas dans l'assistant) | OP (LinkedIn) ; EXP (Instagram) ; ABS dans l'assistant (Instagram, Facebook) |
| 14 | Premier contenu | Étape 6 : thème libre → `POST /api/generate` → relecture → `POST /api/remarks` (consignes tirées de la relecture) → `POST /api/drafts` (statut brouillon). Rien n'est publié | OP |
| 15 | Sauvegarde et reprise | Profil enregistré à chaque étape (`PUT /api/profile`) ; étape en `sessionStorage` ; pas de reprise inter-appareils de l'étape (le profil, lui, est repris) | OP (partiel) |
| 16 | Événements d'activation mesurés | Voir G | OP partiel |
| 17 | Différences individuel / Agence | §3 | OP |
| 18 | Fonctionnalités désactivées encore présentes | Reliquats textuels « lead » (§4). Le garde-fou D3 masque déjà scoring, réponse IA aux commentaires et engagement automatique dans l'application ; l'assistant n'embarque aucun de ces modules | DÉS (reliquats textuels seulement) |

## 6. Après l'assistant : prolongement par l'usage

- `lib/nextSteps.js` : carte « Prochaine étape recommandée », liste ordonnée (premier post, erreurs de publication, posts à valider, habitude détectée, identité, entreprise…), « Plus tard » masque une étape 7 jours (`SNOOZE_DAYS`).
- `PROFILE_STAGES` (6 étapes de profil) : identity, audience (« Votre entreprise »), leads (« Vos contacts »), voice, **sources** (« Vos sources », 5 min), **rhythm** (« Votre rythme et vos connexions », 2 min). Les deux dernières n'existent **que** dans le profil, pas dans l'assistant.
- `lib/profileCompanion.js` : compagnon de profil (textes par champ).
- E-mails d'accueil `onboardingMail` (jours d1, d3, d7 ; `lib/engagementEmails.js`, tâche `onboarding`).
