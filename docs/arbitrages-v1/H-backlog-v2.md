# H — Backlog consolidé V2 (tient compte de vos arbitrages)

Aucune ligne ne démarre sans votre **validation explicite**. Colonnes : complexité S (< 1 j), M (1–3 j), L (> 3 j) ; régression F/M/E (tests source-string existants sur les pages = risque plus élevé). Contraintes permanentes : **tarifs inchangés, moteurs éditoriaux inchangés, fichiers gelés intacts, aucun autre projet Wharf, aucune fusion de branche, aucun déploiement**.

## Phase 0 — Autorisations et données (avant tout code)
| ID | Action | Fichiers / outils | Dépend de | Critères d'acceptation | Cx | Régr. | Validation |
|---|---|---|---|---|---|---|---|
| V0-1 | Contrôle public du site (sitemap, redirections, canonical) | `scripts/site-public-check.sh` | — | Sortie reçue ; confrontée aux 33 URLs et au code | S | — | Vous (exécution) |
| V0-2 | Relevé de production (réglages non secrets) | `scripts/prod-survey.sh` | — | `SITE_*`, `EDITORIAL_ENGINE/ADVISOR`, `PERFORMANCE_INSIGHTS`, `ACCESS_MODE`, `COMPLIANCE_FEATURES` connus | S | — | Vous |
| V0-3 | Export des contenus éditables | `scripts/export-contenus-editables.mjs` | autorisation écrite | JSON reçu, empreintes vérifiées, fichier supprimé du serveur | S | — | **Autorisation explicite** |
| V0-4 | Étude marketing, prompt directeur, liste des 33 URLs | — | vous | Transmis | — | — | Vous |

## Phase 1 — P0 véracité (plan : document D)
| ID | Action | Fichiers | Dépend de | Critères d'acceptation | Cx | Régr. | Validation |
|---|---|---|---|---|---|---|---|
| V1-1 | Retirer leads/interactions/pilote automatique du comparatif | `lib/planFeatures.js` (+ vérif. `app/app/page.js:9667,9842`) | décisions D §7 | Plus de motif interdit ; comparatif applicatif lisible | S | M | Vous |
| V1-2 | Corriger `/fonctionnalites` et `/comment-ca-marche` | `app/fonctionnalites/page.js`, `app/comment-ca-marche/page.js` | V1-1, décision routes (I §2) | Sections Leads/Interactions retirées ; méta corrigée | M | M | Vous |
| V1-3 | Corriger l'assistant public | `app/api/chat/route.js` (prompt) | V1-1 | Prompt sans promesse désactivée ; prix identiques | S | F | Vous |
| V1-4 | Corriger accueil historique et offres par défaut | `components/home/LegacyHome.js`, `lib/landing.js`, `components/BrandMotion.js` (retrait de l'animation) | V0-3 | Idem ; animation retirée de la page | M | M | Vous |
| V1-5 | Reformuler « rien n'est publié sans votre action » et séparer programmation/publication autonome | `lib/footer-pages.js`, `lib/planFeatures.js`, `app/fonctionnalites` | V0-3 | Exception dite partout, comme `/produit/methode` | S | F | Vous |
| V1-6 | Textes en base (CGU, confidentialité, sécurité, landing) | administration (après export) | V0-3, juriste | « À COMPLÉTER » absent ; CGU §6 juste ; confidentialité cohérente avec la fonction désactivée | M | F | **Juriste + vous** |
| V1-7 | Tests garde-fou | `scripts/promesses-desactivees.test.mjs`, test de cohérence tarifaire | V1-1…5 | Suite complète verte (référence 656/661, 0 échec) | S | F | Vous |

## Phase 2 — Positionnement et pages prioritaires (ordre = vos priorités)
| ID | Action | Fichiers | Dépend de | Critères d'acceptation | Cx | Régr. | Validation |
|---|---|---|---|---|---|---|---|
| V2-1 | **Accueil** : douleur, exemple fictif en tête, trois portes, signature provisoire en constante unique | `components/home/HomeV2.js` | Phase 1 ; étude marketing ; arbitrage A1 Lot 01 | Exemple visible au 1er écran ; pas de signature dans les métadonnées ; tests `accueil.test.mjs` verts | L | E | Vous |
| V2-2 | **Produit** par pôles avec maturité affichée | `app/produit/page.js`, `lib/produitPages.js` | V2-1 | Aucune puce supprimée ; « Intelligence éditoriale : partielle » | M | M | Vous |
| V2-3 | **Agences** enrichie (douleurs, démo, prouvé/à prouver, CTA) | `app/agences/page.js` | V2-1, V2-6 | Aucune page Studio ; contenu actuel conservé ; prix inchangé | M | M | Vous |
| V2-4 | **Preuves** en 4 familles + travaux futurs marqués | `app/preuves/page.js`, `lib/e4Page.js` (**résultats d'E4 inchangés**) | `SITE_PREUVES`, volet F | E4 intact (tests `preuves-e4.test.mjs`, `e4-*.test.mjs`) ; mention de périmètre | M | M | Vous |
| V2-5 | **Consultants et experts** | nouvelle page + drapeau + `lib/siteNav.js`, `app/sitemap.js` | V2-1, V2-6 | Démonstration et preuve dans les deux premiers tiers | M | M | Vous |
| V2-6 | **Démonstrations** (2 scénarios complets, 3e étiqueté) | nouvelle page ; contenus fictifs préparés | décision scénario 3 | Aucune génération publique ; étiquettes Disponible/Prospectif | M | F | Vous |
| V2-7 | **Entreprises** (recrutement de pilotes) | nouvelle page légère | V2-6, pilote | « Ce que nous ne promettons pas » explicite ; candidature | S | F | Vous |
| V2-8 | Navigation « Pour qui » ; pied de page | `lib/siteNav.js`, `components/SiteHeader.js`, `SiteFooter.js` | V2-5…7 | ≤ 7 entrées ; aucun lien vers page fermée ; `navigation.test.mjs` vert | M | M | Vous |
| V2-9 | Formulaire : champ `segment` ; événements Umami | `app/contact/ContactForm.js`, `app/api/contact/route.js`, `components/Analytics.js` | V2-5…7 | Événements sans cookie ; DNT/GPC respectés ; registre RGPD mis à jour | M | M | Vous + juriste |

## Phase 3 — Éditorial / SEO (trois territoires)
| ID | Action | Fichiers | Dépend de | Critères d'acceptation | Cx | Régr. | Validation |
|---|---|---|---|---|---|---|---|
| V3-1 | Relire les 18 articles (export) ; retouches **ciblées** | base (admin) | V0-3 | Titres et URLs inchangés ; chaque retouche validée | M | F | Vous |
| V3-2 | Bloc auteur/relecture, date de mise à jour, `alt` des couvertures, BreadcrumbList | `app/blog/[slug]/page.js` | décision signature | JSON-LD valide ; `alt` non vide | M | M | Vous |
| V3-3 | Programme de 9 articles (3 territoires) | rédaction | V3-1 | Auteur, sources, relecture ; aucune fonction désactivée promise | L | F | Vous |
| V3-4 | Décision et exécution sur les redirections (enrichir `/produit` ou corriger) | `lib/redirections.js`, `app/produit/*` | V0-1/2, I §2 | 308 uniquement vers destinations équivalentes | M | M | Vous |
| V3-5 | Mesures réelles (Lighthouse, accessibilité, Search Console) | — | production | Rapport chiffré sans extrapolation | S | — | — |

## Phase 4 — Preuves (programme F)
| ID | Action | Dépend de | Critères | Cx | Validation |
|---|---|---|---|---|---|
| V4-1 | E5 : réplication d'E4 (briefs complets/incomplets), version actuelle | V0-2, autorisation de génération | Protocole figé + empreinte avant génération ; second relecteur ; résultats publiés tels quels | L | Vous |
| V4-2 | Pilote et entretiens | décision de lancement | Cohorte, `pilot-metrics`, entretiens ; RGPD | L | Vous |
| V4-3 | E6 documents réels, E8 identité, E9 continuité | V4-2 | Accords écrits ; grilles écrites avant | L | Vous |
| V4-4 | E7 pertinence du raisonnement | juges | Grille, juges indépendants | L | Vous |

## Transmis aux chantiers produit et sécurité (hors périmètre de ce backlog)
Écrans Interagir/Leads encore visibles dans l'application (403) ; étape « Leads » de l'inscription ; e-mails d'équipe renvoyant vers ces fonctions ; test de `factIsGrounded` ; contrôle texte↔code des durées de `/securite` ; DPA des sous-traitants ; région de la base.

## Séquence recommandée
V0 → V1 (P0) → V4-2/V4-1 en parallèle (preuves et pilote ne bloquent pas le site) → V2-1 à V2-4 → V2-5 et V2-6 → V2-7 à V2-9 → V3. **Nombre de pages nouvelles : trois** (consultants et experts, démonstrations, entreprises-pilote).
