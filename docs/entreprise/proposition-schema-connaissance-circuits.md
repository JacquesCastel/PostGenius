# Offre Entreprise : changements de base de données pour les lots « Connaissance » et « Circuits »

Date : 19 décembre 2026. Statut : **proposition à valider par le gérant**. Aucun code n'est écrit, aucune base n'est touchée. Elle fait suite à la comparaison des écrans 06, 10 et 04 des wireframes avec l'application (étapes 1 à 9 déjà fusionnées).

Règles rappelées : tous les changements ci-dessous sont **additifs** (colonnes facultatives ou avec une valeur par défaut, ou nouvelle table). Ils sont appliqués par le gérant lui-même avec `npx prisma db push`, jamais avec `--accept-data-loss`. Les lignes existantes gardent leur comportement actuel. Les fichiers gelés (`docs/demo-editoriale/gel-demo-empreintes.md`) ne sont pas modifiés sans accord explicite.

## 1. Vue d'ensemble : ce qui demande vraiment un changement de base

Une première lecture avait classé tout ce qui suit comme « changement de base ». À l'examen, une partie se fait **sans rien changer** à la base :

| Besoin (maquette) | Changement de base ? | Comment |
|---|---|---|
| Motifs des demandes de modification (11) | **Non** | Le motif (liste fermée) est enregistré dans le journal d'audit, dans `meta.motif` de l'événement « modification demandée » (champ JSON existant). Les statistiques de l'écran 11 le lisent. |
| Temps passé à chaque étape (11) | **Non** | `Draft.reviewFlow` est déjà un champ JSON : on y ajoute la date d'entrée dans chaque étape. Valable pour les posts à venir, pas pour les anciens. |
| Publication urgente par un administrateur (10) | **Non** | Le post passe « validé » avec le nom de l'administrateur, la mention « publication urgente » et un événement dédié dans le journal d'audit. |
| Circuit par page ou par voix (10) | **Oui, une colonne** | Voir 3.1. |
| Validateur externe dans le circuit (10) | **Oui, une table** | Voir 3.2. |
| Partager les enseignements du coach (12) | **Oui, une colonne** | Voir 3.3. |
| Sources partagées avec droits d'accès (06) | **Oui, deux colonnes** | Voir 2, avec une contrainte de gel. |
| Durée de session et clés d'accès IA (04) | **Oui, deux colonnes** | Voir 3.4, avec une contrainte de gel. |

## 2. Lot « Connaissance » (maquette 06, exigence E4)

### Ce qui existe
`KnowledgeSource` appartient à un compte (`userId`), éventuellement à une thématique (`contextId`) ; un indicateur `shared` la rend utilisable pour toutes les thématiques du compte. Il n'y a **aucun droit d'accès** : toute personne qui peut écrire pour ce compte voit et utilise toutes ses sources.

### Changement proposé
```prisma
model KnowledgeSource {
  // …colonnes existantes…
  // Qui peut utiliser la source dans l'organisation : all (défaut, comportement actuel) | authors (auteurs, administrateurs, propriétaire) | admins (administrateurs et propriétaire)
  audience  String  @default("all")
  addedById String? // personne qui a ajouté la source (colonne « Ajoutée par »)
}
```
Les sources existantes passent à `all` : rien ne change pour elles.

### La contrainte : le gel
La maquette dit : « Une source n'est proposée à la rédaction que pour les personnes qui y ont droit. » Or c'est la sélection des sources pour la rédaction qui décide, et elle se trouve dans des fichiers **gelés** (`lib/knowledge.js`, `lib/postContext.js`, `lib/generationSource.js`, `lib/languageStore.js`). Trois façons de faire :

- **A. Droits sur l'écran seulement (sans toucher au gel).** L'audience décide qui voit, ajoute, modifie et supprime une source dans l'écran « Connaissance ». La rédaction continue d'utiliser toutes les sources du compte. **La phrase de la maquette ne serait pas vraie** : un auteur sans droit sur une source pourrait la voir citée dans un post. Je ne recommande pas A, sauf si on écrit sur l'écran « droits de gestion » et non « droits d'usage ».
- **B. Lever le gel sur un seul point (recommandé).** Ajouter, dans la sélection des sources, un filtre « audience ≤ rôle de la personne qui rédige ». Une modification d'une ligne par endroit, mais les fichiers concernés sont gelés : il faut votre accord explicite, une nouvelle publication des empreintes (`gel-demo-empreintes.md`) et la relecture du test `learning-frozen.test.mjs`.
- **C. Aucun droit d'usage tant que le gel dure.** On ne livre que A et on laisse la ligne de la maquette de côté.

### Décisions à prendre
1. A, B ou C ?
2. Trois niveaux fixes (`all`, `authors`, `admins`) suffisent-ils, ou faut-il « une liste de personnes » ou des « équipes nommées » comme sur la maquette (« Équipe communication », « Direction seulement ») ? Les équipes nommées demanderaient **une table de plus** (équipes et leurs membres) ; je les déconseille pour une première version.

## 3. Lot « Circuits » (maquettes 10, 12, 04)

### 3.1 Circuit par page ou par voix (maquette 10)
Aujourd'hui : un seul circuit par organisation (`Agency.reviewWorkflow`). Mais la règle est **déjà résolue par compte** : `reviewRuleFor(userId)` (dans `lib/internalReview.js`, non gelé) reçoit l'identifiant du compte du post. Une page de l'offre Entreprise est un compte géré, une voix est le compte d'un membre : le compte est donc la bonne clé.

```prisma
model Agency {
  // …
  // Circuits propres à un compte (page ou voix) : { "<idCompte>": { required: boolean, steps: [...] } } ; un compte absent suit le circuit par défaut (reviewWorkflow)
  reviewCircuits Json?
}
```
Une colonne, pas de nouvelle table. Comportement actuel conservé pour tous les comptes tant qu'aucun circuit propre n'est enregistré. Seul `lib/internalReview.js` change pour lire le circuit du compte avant le circuit par défaut ; les appels existants à `reviewRuleFor` (brouillons, validation, modification d'un post, planificateur) en profitent sans modification.

### 3.2 Validateur externe dans le circuit (maquette 10, étape « relecture juridique »)
Aujourd'hui, le lien privé existe pour **le client** d'une agence (`ApprovalLink`, un seul lien par compte). Il ne convient pas à un avocat ou un conseil, qui valident des posts de plusieurs comptes.

```prisma
model ExternalReviewer {
  id        String    @id @default(cuid())
  agencyId  String
  agency    Agency    @relation(fields: [agencyId], references: [id], onDelete: Cascade)
  name      String
  email     String
  token     String    @unique // lien privé : ne donne accès qu'aux posts envoyés à cette personne
  createdAt DateTime  @default(now())
  revokedAt DateTime?
  @@index([agencyId])
}
```
Nouvelles pages publiques (sans compte), donc **la partie la plus sensible** : jeton long et aléatoire, accès limité aux posts qui lui sont envoyés, révocable, journal d'audit à chaque décision. À valider : durée de validité du lien, et ce que l'on conserve de cette personne (nom et adresse e-mail, donnée personnelle à inscrire au registre des traitements).

### 3.3 Partager les enseignements du coach (maquette 12)
```prisma
model Agency {
  // …
  // Qui voit les enseignements du coach d'une page : admins (défaut) | team (toute l'équipe, avec leurs limites)
  coachShare String? 
}
```

### 3.4 Sécurité : durée de session et clés d'accès IA (maquette 04)
```prisma
model Agency {
  // …
  sessionMaxHours Int?                         // durée maximale d'une session ; nul = durée habituelle
  aiKeysReadOnly  Boolean @default(false)      // clés d'accès des assistants IA limitées à la lecture et aux brouillons
}
```
**Contrainte de gel** : la durée d'une session se décide à la création de la session, dans `lib/session.js` (gelé). On peut la faire respecter sans toucher ce fichier (vérification dans le contrôle d'accès des routes), mais c'est plus intrusif et mal testable sans navigateur. À décider : on garde la durée habituelle et on retire la ligne de la maquette, ou on lève le gel de `lib/session.js` pour ce seul point. L'interrupteur « clés d'accès en lecture seule » ne touche aucun fichier gelé.

## 4. Récapitulatif des changements de schéma

Tous additifs, à appliquer par vous avec `npx prisma db push` :

| Élément | Type | Défaut | Lot |
|---|---|---|---|
| `KnowledgeSource.audience` | colonne texte | `all` | Connaissance |
| `KnowledgeSource.addedById` | colonne texte facultative | nul | Connaissance |
| `Agency.reviewCircuits` | colonne JSON facultative | nul | Circuits |
| `ExternalReviewer` | nouvelle table | — | Circuits |
| `Agency.coachShare` | colonne texte facultative | nul | Circuits |
| `Agency.sessionMaxHours` | colonne entière facultative | nul | Sécurité (sous réserve du gel) |
| `Agency.aiKeysReadOnly` | colonne booléenne | `false` | Sécurité |

## 5. Ordre de livraison proposé

Chaque ligne est une PR distincte, validée et fusionnée seule.

1. **Sans changement de base** : motifs de modification (liste fermée saisie par le validateur, dans le journal d'audit), temps par étape, publication urgente. Les statistiques de l'écran 11 les affichent.
2. **Schéma A** (une seule commande de votre côté) : `Agency.reviewCircuits`, `Agency.coachShare`, `Agency.aiKeysReadOnly`. Puis le circuit par page ou voix, le choix de partage du coach et l'interrupteur des clés d'accès.
3. **Schéma B** : `ExternalReviewer`. Puis le validateur externe : étape du circuit, lien privé, pages publiques, journal. Revue de sécurité avant fusion.
4. **Schéma C** : `KnowledgeSource.audience` et `addedById`. Puis l'écran « Connaissance » (liste avec droits, voix, pages) selon votre choix A, B ou C du point 2.
5. **Durée de session** : seulement si vous levez le gel de `lib/session.js`.

## 6. Ce que cette proposition ne fait pas

- Elle n'écrit aucun code et ne modifie aucune base.
- Elle ne couvre pas le contrat type, l'accord de sous-traitance (DPA), le registre des traitements, ni le virement, le bon de commande et la TVA intracommunautaire : ces points restent hors code.
- Les temps par étape et les motifs ne concernent que les posts passés en validation **après** leur mise en service.
