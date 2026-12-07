# C — Diagrammes de parcours (existant)

Les diagrammes décrivent le code actuel. Ils n'ont aucune valeur de parcours cible.

## C1. Parcours individuel (Expert), de l'inscription au tableau de bord

```mermaid
flowchart TD
  A[Site / lien avec utm_source] --> B[POST /api/auth/register<br/>essai 14 j, sans carte]
  B --> V{E-mail à vérifier ?}
  V -- oui --> V1[Mail de vérification<br/>l'accès à l'app reste possible selon needsEmailVerification]
  V -- non --> G
  V1 --> G{profile.onboardedAt nul ?}
  G -- non --> Z[Tableau de bord]
  G -- oui --> S0{Départ}
  S0 -- nom et expertise connus --> S2
  S0 -- LinkedIn vient d'être connecté --> S5
  S0 -- sinon / reprise sessionStorage --> S1
  S1[1 Qui êtes-vous ?<br/>obligatoire : nom + expertise] --> S2
  S2[2 Sites et entreprise<br/>obligatoire : activité + site confirmé ou saisie manuelle<br/>POST /api/profile/analyze] --> S3
  S2 -. sites supplémentaires .-> C2[POST /api/contexts kind=activity]
  S3[3 Cible et contacts<br/>tout facultatif] --> S4
  S4[4 Voix<br/>import d'anciens posts, consignes, ton, langue] --> S5
  S5[5 Où publier<br/>OAuth LinkedIn profil / page] --> S6
  S5 -. OAuth aller-retour .-> S5
  S6[6 Premier post<br/>POST /api/generate, /api/remarks, /api/drafts] --> R
  S1 & S2 & S3 & S4 & S5 -. Passer la configuration .-> R
  S6 -. Passer cette étape .-> R
  R[Récapitulatif<br/>PUT /api/profile onboarded=true] --> Z
  Z --> N[Carte Prochaine étape + e-mails d1, d3, d7]
```

Chaque « Continuer » exécute `PUT /api/profile` (enregistrement de l'étape). Seule l'étape en cours est tenue dans `sessionStorage`.

## C2. Parcours Agence (création et configuration d'un client)

```mermaid
flowchart TD
  O[Propriétaire de l'agence] --> K[POST /api/agency/clients<br/>plafond 25, plan agence forcé]
  K --> Q{guided ?}
  Q -- non --> D[onboardedAt = maintenant<br/>profil réputé rempli]
  Q -- oui --> W[onboardedAt nul]
  W --> A1[Assistant forClient dans l'espace du client]
  A1 --> B1[1 Son entreprise<br/>nom obligatoire + activité]
  B1 --> B2[2 Contacts]
  B2 --> B3[3 Sa voix]
  B3 --> B4[4 Sa page LinkedIn<br/>connectée par l'agence ou plus tard]
  B4 --> B5[5 Son premier post]
  B5 --> B6[6 Une personne à gérer ?<br/>non : la page suffit / oui : nom]
  B6 --> F[PUT /api/profile onboarded=true<br/>retour Mes clients]
  D --> L[Liste Mes clients<br/>rappel Configuration à terminer si onboardedAt nul]
  F --> L
```

## C3. Conditions, branches et dépendances

| Branche | Condition (code) | Effet |
|---|---|---|
| Porte de l'assistant | `!profile.onboardedAt` ET non super-admin ET non vue agence ET non support en impersonation | l'application entière est remplacée par l'assistant |
| Support en impersonation | `impersonating.support` | assistant non affiché ; mention « configuration pas terminée par ce client » |
| Étape de départ | `hasText(name) && hasText(expertise)` → étape 2 | saute « Qui êtes-vous ? » |
| Retour OAuth LinkedIn | `linkedinConnected` | reprend à « Où publier » |
| Page entreprise | `user.plan !== "essentiel"` | offre la connexion de page ; sinon mention « offre Pro » |
| Analyse du site | `POST /api/profile/analyze` | pré-remplit (individuel : relecture et confirmation ; client : application directe, champs déjà remplis conservés) |
| Accès | `checkAccess` n'est exigé que si `STRIPE_SECRET_KEY` est défini ; essai en cours ou abonnement vivant | génération du premier post bloquée si l'essai est expiré |
| Quotas | `lib/plans.js`, `lib/gating.js` | Essentiel : 15 posts/mois, 0 image, 5 sources, 10 min de dictée, 1 utilisateur |
