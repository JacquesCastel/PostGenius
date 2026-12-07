# Vercéa — Restitution d'exécution (A. stabilisation · B. site commercial · C. conception)

Date : 2026-12-07 · Branche P0 : `claude/p0-promesses-desactivees-1796646852` (commits 8b9121a, 41d2fa3) · Base : main 50b613d.
Rien n'est fusionné, rien n'est en production. Aucune modification des tarifs, quotas, moteurs A/B/B2/B2b. Aucun développement pour le chantier C.

---

## 1. Rapport de recette P0

### 1.1 Résultats techniques
| Contrôle | Résultat |
|---|---|
| `next build` (env factice) | OK, code de sortie 0, après le dernier commit |
| `node --test scripts/*.test.mjs` | 672 tests : 667 OK, 0 échec, 5 ignorés (ignorés = déjà le cas sur main) |
| Tests ajoutés | `scripts/promesses-desactivees.test.mjs` (11 tests : absence des promesses retirées, routes non modifiées, LeadsView, texte des offres) |
| Compatibilité main | `git merge-tree` avec origin/main : aucun conflit |
| Fichiers gelés / moteurs A, B, B2, B2b | non touchés ; tests de gel verts |
| Routes API (logique) | une seule modification : `GET /api/leads` ajoute `scoringAvailable` (lecture seule, additif) |
| Tarifs, quotas, plans | inchangés ; seul un libellé de liste d'offre est reformulé |

### 1.2 Rendus publics vérifiés (rendu serveur local)
Accueil, `/fonctionnalites`, `/comment-ca-marche`, `/tarifs`, Sécurité : plus aucune promesse d'alertes de commentaires de page, de scoring/qualification IA, de suggestion de réponse IA, d'engagement automatique, ni de « programmation/interactions » non tenues. `/produit` renvoie 404 uniquement à cause du drapeau par défaut (non modifié). `/motion` : `notFound()` provisoire.

### 1.3 Comparateur d'offres dans l'application
La liste de comparaison est la même source que `/tarifs` (`lib/planFeatures.js`) : la correction est donc identique des deux côtés. Le rendu authentifié dans un navigateur n'a pas pu être contrôlé depuis ce conteneur (pas de compte, pas de base). À faire en recette côté vous : ouvrir l'application connectée → Paramètres/Offres, vérifier la ligne « Base de contacts : ajout à la main… » et « Programmation de vos publications ».

### 1.4 Parcours vers les fonctions désactivées
| Élément | État |
|---|---|
| Écran Contacts (LeadsView) | **Corrigé** : boutons « Qualifier » et « Approche » masqués, note explicative ; ajout manuel, statut, notes, export CSV conservés |
| Menus « Interagir » / « Leads », étape d'onboarding « leads », écran EngageView, ShareView:205, AgencyExtras:48 | **Non modifiés** : nécessitent un drapeau global (ex. `disabledFeatures` additif dans `GET /api/profile`). Décision D3 |
| Emails/notifications (`leadsMail`, `pageComments`, `emailKinds`, `teamEmails`, `adminMail*`) | Non modifiés, silencieux de fait (aucun lead créé tant que la capture est coupée). À vérifier avec la liste des types d'emails réellement envoyés |

### 1.5 Affirmations sécurité / traitement des données
| Affirmation | Vérifiée dans le code ? | Action |
|---|---|---|
| Mots de passe hachés bcrypt (coût 12) | Oui : `app/api/auth/register/route.js:49` | texte exact |
| Tokens LinkedIn chiffrés AES-256-GCM | Oui : `lib/crypto.js` | texte exact |
| Cookie de session httpOnly, JWT signé ; session support 2 h / normale 30 j | Oui | texte exact |
| Réinitialisation de mot de passe : jeton à usage unique, 1 h, limité à 5 demandes / 15 min | Oui | texte exact |
| HSTS, X-Frame-Options DENY | Oui : `next.config.mjs` | texte exact |
| Clés API stockées hachées (SHA-256) | Oui : `lib/apiKeys.js` | texte exact |
| MCP : 60 requêtes/min ; ne peut ni programmer ni publier | Oui | texte exact ; « plafonnées par heure » **faux** → « par minute » |
| Audio jamais enregistré ; transcription conservée 24 h | Oui : `lib/voice.js`, `lib/mediaJobs.js` | texte exact |
| Purge des contacts issus de commentaires à 48 h | Oui : `lib/leads.js` | texte exact |
| Umami : respecte Do Not Track / GPC | Oui : `components/Analytics.js` | texte exact |
| Alerte sauvegarde manquée à 36 h | Oui : `lib/backupHealth.js` | texte exact |
| Suppression des données LinkedIn à la demande | Oui, périmètre à confirmer (`delete-data` supprime compte LinkedIn et notifications) | à confirmer |
| 14 sauvegardes conservées, SCC/DPA signés, délai de grâce de paiement 7 jours, rétention 24 h du profil | **Non vérifiable dans le code** | validation Jacques / juridique avant de les écrire |

### 1.6 Validations juridiques nécessaires
Confidentialité (sections « Données reçues de LinkedIn », durées, sous-traitants), CGU (clause de publication autonome, désactivée par défaut), Mentions légales (directeur de la publication, hébergeur, graphie de la marque), mention SCC/DPA, durée des sauvegardes. Aucun de ces textes n'est réécrit dans le code ; seules des propositions figurent dans `PACK_TEXTES_BASE.md`.

---

## 2. Points bloquants

1. **Contenus en base** : les 4 pages légales (SiteContent) et 7 articles du blog contiennent des promesses retirées du code ; seule une saisie en base (par vous) les corrige. Tant qu'elle n'est pas faite, le site public contredit l'application.
2. **Drapeaux de production inconnus** (`SITE_*`, `COMPLIANCE_FEATURES`, redirections actives, 33 URL) : sortie de `scripts/site-public-check.sh https://vercea.app` à fournir.
3. **Validation juridique** des textes Confidentialité/CGU/Mentions avant publication.
4. **Parcours résiduel** (menus Interagir/Leads, onboarding) : cohérence partielle tant que D3 n'est pas tranchée.
5. **Chantier B** : la signature et les textes finaux ne sont pas fixés (validation spécifique avec ChatGPT) ; aucune page commerciale ne peut être publiée avant.
6. Non bloquants mais ouverts : `AGENCY_AI_MONTHLY_BUDGET_EUR` non défini ; DPA fournisseurs ; accord écrit LinkedIn ; suppression des copies d'export.

---

## 3. Plan de déploiement coordonné (code + contenus) — rien sans votre feu vert

| Étape | Qui | Action | Retour arrière |
|---|---|---|---|
| 0 | Jacques | Valider ce rapport, trancher D1–D3 | — |
| 1 | Jacques | Sauvegarde base (`pg_dump`) + noter les valeurs actuelles des 4 `SiteContent` | — |
| 2 | Jacques | Fusionner la PR P0 (à ouvrir sur demande) puis déployer (`git pull && docker compose up -d --build`) | redéployer le commit précédent |
| 3 | Jacques | Recette en production : accueil, fonctionnalités, tarifs, écran Contacts, comparateur connecté | rollback étape 2 |
| 4 | Jacques | Saisie des textes de `PACK_TEXTES_BASE.md` en base (Sécurité d'abord, puis Confidentialité/CGU/Mentions **après** validation juridique) | restaurer valeurs notées à l'étape 1 |
| 5 | Jacques | Corrections des articles (1, 5, 12, 14, 15, 16, 2/3/10), un par un, relecture publique | restaurer l'ancien texte |
| 6 | Jacques | `scripts/site-public-check.sh` : doit être propre | — |

Ordre voulu : le code d'abord (il retire les promesses), les contenus ensuite ; jamais l'inverse, pour ne jamais annoncer ce que l'application ne fait pas.

---

## 4. Backlog opérationnel actualisé

**A. Stabilisation (priorité 1, périmètre autorisé)**
- A1 P0 : code (fait, en attente de fusion) · contenus en base (pack prêt).
- A2 Parcours résiduels (menus, onboarding, EngageView) — après D3.
- A3 Mentions légales/CGU/Confidentialité après validation juridique.
- A4 Variables de production : budget IA agences, drapeaux SITE_*.
- A5 Rendre `/motion` définitif (404 ou retrait) selon décision.
- A6 Clôture : suppression des exports, rotation si nécessaire.

**B. Site commercial** — voir §5 (Agences en priorité).

**C. Intelligence stratégique (conception seulement)** — en attente du dossier ChatGPT : spécification métier, architecture fonctionnelle, user stories, wireframes. Aucune entité, route, interface ni moteur. Cartographie technique en lecture seule : `docs/arbitrages-v1/M-…`.

**Programme expérimental** — voir §6 (E5, E7, P, E6) ; aucun lancement sans protocole et budget validés.

---

## 5. Plan d'implémentation du site commercial, lot par lot

Principes : partir des problèmes professionnels du lecteur, pas des fonctionnalités ; conserver URLs, charte, composants, SEO ; conserver les pages méthode/vérification/scoring et le test E4 ; ne fixer ni signature ni texte marketing final ; chaque lot derrière un drapeau, publié seulement après validation explicite.

| Lot | Contenu | Prérequis | Critère de sortie |
|---|---|---|---|
| **S0** | Socle : navigation cible, gabarit de page commerciale, drapeaux par page, redirections prévues (aucune URL existante supprimée) | P0 déployé, check public propre | Navigation en préproduction, aucune régression SEO |
| **S1 — Agences (priorité)** | Page Agences : problèmes d'une agence (multi-clients, validation client, traçabilité, isolement des comptes, facturation), preuves existantes, parcours pilote | Wireframe à ajouter (absent de K), textes validés | Page publiée derrière drapeau, relue |
| **S2** | Accueil : ouverture par les problèmes professionnels, double horizon (court terme / cible) | Texte validé (ChatGPT) | A/B ou relecture ; pas de signature figée |
| **S3** | Produit : 5 pôles en réécriture du contenu actuel, sans promesse de fonction désactivée | S2 | Cohérence code/contenu vérifiée par test |
| **S4** | Preuves : méthode, vérification, scoring, E4 conservés et réorganisés | Résultats E5/E7 si disponibles | Aucune chiffre sans source |
| **S5** | Consultants et experts, Démonstrations (2 scénarios) | S3 | Scénarios rejouables |
| **S6** | Entreprises : uniquement recrutement de pilotes (formulaire de candidature, pas de vente) | Protocole P validé | Cadre pilote écrit |
| **S7** | SEO : redirections, maillage, sitemap, structured data | S1–S6 | Check public propre |

Wireframe Agences à produire avant S1 (je peux l'ajouter à K sur demande).

---

## 6. Programme expérimental — protocoles révisés (résumé)

Règle commune : aucune génération sans protocole + budget validés ; temps humain plafonné par essai ; verdict à trois issues.

| Essai | Objet | Plafond temps humain | Succès | Échec | Non concluant |
|---|---|---|---|---|---|
| **E5** | Fiabilité factuelle des posts | ≈ 25 h (relecture d'un échantillon fixé à l'avance) | taux d'affirmations vérifiables correctes ≥ seuil fixé avant l'essai, sans erreur critique | seuil non atteint ou ≥ 1 erreur critique non détectée | échantillon insuffisant, désaccord entre relecteurs au-delà d'un taux fixé |
| **E7** | Pertinence du raisonnement éditorial | ≈ 30 h | recommandations jugées pertinentes par ≥ la majorité de relecteurs, supérieure à la référence | inférieure ou égale à la référence | variance relecteurs trop élevée |
| **P** | Recrutement et expérimentation pilotes | ≈ 40 h | nombre de pilotes engagés atteint, avec usage mesuré sur la durée prévue | recrutement sous le minimum | abandon pour causes externes |
| **E6** | Documents réels | à définir | conditionné à documents disponibles ET autorisés | — | non lancé tant que non autorisé |

Seuils chiffrés : à fixer par vous avant tout lancement (D5). Ordre : E5 → E7 → P → E6.

---

## 7. Décisions nécessitant votre validation

- **D1** Valider le plan de déploiement §3 (code d'abord, contenus ensuite) et l'ouverture de la PR P0.
- **D2** Saisie des textes en base : vous la faites vous-même, un texte à la fois, avec relecture juridique pour les pages légales ?
- **D3** Menus « Interagir » / « Leads », onboarding : masquer via un drapeau global additif (`disabledFeatures`) maintenant, ou attendre ?
- **D4** `/motion` : 404 définitif ou retrait du code ?
- **D5** Seuils de succès/échec de E5, E7, P, plafond de temps humain et de budget.
- **D6** Ajouter Agences au wireframe K et démarrer S0/S1 en parallèle de A (sans publication).
- **D7** Rédaction finale de la signature et des textes commerciaux : sera traitée avec ChatGPT ; je n'en fixe aucun.
- **D8** Confirmation des éléments non vérifiables (sauvegardes 14 jours, SCC/DPA, délai de grâce 7 jours, rétention profil 24 h).
