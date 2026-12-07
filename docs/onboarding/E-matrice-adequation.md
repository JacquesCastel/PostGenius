# E — Matrice d'adéquation : capacités existantes × univers

Aucune capacité non démontrée n'est présentée comme disponible. Les colonnes disent **ce que le code permet aujourd'hui**, pas ce que le parcours cible devrait faire. Statuts : OP / EXP / DÉS / ABS / DÉP (voir README).

Lecture des univers : **01 Expert** (Essentiel, Pro ; consultant, indépendant), **02 Agence** (multiclient), **03 Entreprise** (pilote organisationnel).

| Capacité | 01 Expert | 02 Agence | 03 Entreprise | Remarques |
|---|---|---|---|---|
| Inscription, essai 14 j, attribution utm | OP | OP (compte propriétaire) | ABS (pas d'inscription organisationnelle) | |
| Profil personne (nom, expertise, titre) | OP | OP (côté équipe) ; client = entreprise, personne facultative | OP pour une personne ; pas de notion d'organisation | |
| Entreprise lue depuis le site, confirmation | OP | OP (automatique à l'ouverture) | partiel : un `Context activity` par site | |
| Plusieurs activités / contextes | OP (`Context`) | OP (un compte client par client) | partiel | deux mécanismes distincts : contextes d'un compte vs comptes clients d'agence |
| Cible, objectifs, thématiques | OP | OP | OP | `commGoals`, `targetAudience`, `themes` |
| Piliers éditoriaux | OP hors assistant | OP hors assistant | OP hors assistant | `EditorialPillar` |
| Voix : ton, langue, consignes, import de posts | OP | OP | OP | |
| Éléments de langage proposés/validés | OP hors assistant | OP | OP | `LanguageElement`, `LanguageProposal` |
| Documents (PDF/Word), liens, notes | OP hors assistant | OP hors assistant (100 sources par client) | OP hors assistant | quotas : Essentiel 5, Pro 30, Agence 100/client |
| Dictée, interview, chat de connaissance | OP hors assistant (10 / 60 min par mois) | OP (60 min/client) | OP | |
| Recommandations de sujets | OP (Pro : veille) | OP | OP | `EditorialRecommendation` |
| Premier post sous les yeux du client | OP | OP | OP | brouillon, jamais publié automatiquement |
| Validation par le communicant | OP (`requireValidation`, défaut vrai) | OP (circuit de validation client, `client_decision`) | partiel | |
| Connexion LinkedIn (profil) | OP | OP (par l'agence) | OP | |
| Page entreprise LinkedIn | OP (Pro) | OP | OP | |
| Instagram | EXP | EXP | EXP | configuré en production |
| Facebook | DÉS | DÉS | DÉS | non configuré |
| Équipe et rôles | ABS (1 utilisateur) | OP (5 utilisateurs, rôles, accès clients) | ABS | `AgencyMember`, `ClientAccess` |
| Second espace client / bascule | ABS | OP (25 clients ; impersonation) | ABS | |
| Tableau de bord multiclient, planning, file | ABS | OP (`/api/agency/{dashboard,planning,queue,followup}`) | ABS | |
| Capital éditorial en tant qu'objet unique | ABS | ABS | ABS | l'information est répartie (voir H) |
| Chaîne source → angle → justification → contenu visible à l'écran | ABS | ABS | ABS | trace partielle : `lib/editorial/recoTrace.js`, `generationSource.js` (à confronter) |
| Analyse stratégique / veille d'entreprise | DÉP | DÉP | DÉP | futur chantier |
| Programme pilote Entreprise | ABS | — | ABS | aucune capacité organisationnelle (gouvernance, multi-auteurs, bibliothèque commune) n'est démontrée dans le code |

## Base commune Expert réutilisable

- Les champs de profil et leur enregistrement (`PUT /api/profile`).
- Le moteur de génération et ses sources de contexte (profil, connaissances, mémoire de publication, apprentissage).
- Le composant d'assistant (`OnboardingWizard`) déjà paramétré `forClient`.
- La connexion LinkedIn et le brouillon.

## Écarts Agence / Entreprise à connaître

- **Agence** : le parcours est déjà opérationnel mais il est centré sur « un client = une entreprise (page LinkedIn) », la personne venant en dernier ; l'objet « capital éditorial » est donc porté par le compte client.
- **Entreprise** : aucune structure ne représente une organisation avec plusieurs auteurs ; ne rien présenter comme disponible. Le support de plusieurs contextes d'un même compte n'équivaut pas à une organisation.
