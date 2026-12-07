# Chantier UX — Onboarding et activation : inventaire de l'existant

**Nature : lecture seule.** Aucun code, aucune base, aucun moteur éditorial (A/B/B2/B2b), aucun fichier gelé, aucun tarif ni quota n'a été touché. Ce dossier décrit l'existant à la date du 7 décembre 2026, sur `main` au commit `d21d3c3` (PR #496 à #500 fusionnées ; #498 à #500 pas encore déployées en production à la date de rédaction).

**Ce que ce dossier n'est pas.** Il ne propose aucune architecture UX cible. La conception métier (parcours cibles, formulations, wireframes cibles, critères UX, user stories) revient à ChatGPT. Ici : ce qui existe, ce qui est réutilisable, ce qui contraint.

## Contenu

| Doc | Livrable | Fichier |
|---|---|---|
| A | Inventaire de l'onboarding actuel | `A-inventaire-onboarding.md` |
| B | Représentation de l'existant (wireframes fidèles au code) | `B-representation-existant.html` |
| C | Diagrammes de parcours (individuel, Agence) | `C-parcours.md` |
| D | Cartographie technique par étape | `D-cartographie-technique.md` |
| E | Matrice d'adéquation Expert / Agence / Entreprise | `E-matrice-adequation.md` |
| F | Inventaire des frictions | `F-frictions.md` |
| G | Instrumentation actuelle et données manquantes | `G-instrumentation.md` |
| H | Contraintes et dépendances | `H-contraintes-dependances.md` |

## Légende des statuts (utilisée partout)

- **OP** : existant, opérationnel en production.
- **EXP** : existant, expérimental (derrière un drapeau ou d'usage limité).
- **DÉS** : existant mais désactivé en production (garde de conformité, drapeau absent).
- **ABS** : absent du code.
- **DÉP** : dépend du futur chantier d'intelligence stratégique (non existant).

## Méthode et limites

- Source unique : le code du dépôt (`app/app/page.js`, `app/api/**`, `lib/**`, `prisma/schema.prisma`). Aucun accès à la production ni à la base : **aucun chiffre d'usage** n'est donné (taux de complétion, abandon, etc. : voir G).
- Les wireframes de B sont reconstruits depuis le JSX, pas des captures d'écran de production : ils sont fidèles sur la structure et les textes, pas sur le rendu visuel. Chaque écran porte sa référence de code.
- Production connue : `APP_V2=1`, `COMPLIANCE_FEATURES` absent (donc `lead_scoring`, `comment_reply_ai`, `auto_engagement` désactivés), Instagram configuré, Facebook non configuré.
- Toute affirmation que je n'ai pas pu vérifier dans le code est marquée « à vérifier ».
