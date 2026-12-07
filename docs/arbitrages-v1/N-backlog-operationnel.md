# N — Backlog opérationnel actualisé (après arbitrages V2)

Remplace H pour l'exécution ; H reste la référence d'historique. **Aucune ligne « À valider » ne démarre sans votre validation écrite.** Constantes : aucun changement de tarif, de quota, de moteur éditorial ni de fichier gelé ; aucune intervention sur les autres projets Wharf ; aucune fusion ni déploiement sans validation explicite. Régression : F faible, M moyenne, E élevée (tests source-string sur les pages).

## Phase 0 — Vérifications de production (lecture seule, par vous)
| ID | Action | Statut | Validation |
|---|---|---|---|
| V0-1 | `scripts/site-public-check.sh https://vercea.app` : redirections réellement actives, canonicals, 33 URLs | **À exécuter** | Vous (exécution) |
| V0-2 | `scripts/prod-survey.sh` : `SITE_*`, `ACCESS_MODE` effectif, `EDITORIAL_ENGINE/ADVISOR`, `COMPLIANCE_FEATURES` | **À exécuter** | Vous |
| V0-3 | Export des contenus éditables | **Fait** (2026-12-07) ; supprimer les copies serveur | — |

## Phase 1 — P0 véracité
| ID | Action | Statut | Validation requise |
|---|---|---|---|
| V1-1 à V1-5, V1-7 | Correctif code : comparatif, `/fonctionnalites`, `/comment-ca-marche`, accueil, assistant public (prompt seul), publication autonome, animation retirée, test garde-fou | **Préparé** sur branche `claude/p0-promesses-desactivees-*` (diff : `docs/phase3-p0/RAPPORT_P0.md`) | Relecture du diff ; build CI ; **autorisation de fusion** ; **autorisation de déploiement** |
| V1-6 | Textes en base : Sécurité, Confidentialité, CGU, Mentions, 18 articles | **Pack de textes proposé** (`docs/phase3-p0/PACK_TEXTES_BASE.md`) ; rien saisi | Vous (saisie ou autorisation de saisie) ; **juriste** pour Confidentialité, CGU, Mentions ; vérification technique du traitement des données (nom transmis ou non à l'IA, durées) |
| V1-8 | Vérifier `ACCESS_MODE` effectif et retirer `/beta` de l'article 5 | À faire après V0-2 | Vous |
| V1-9 | Décision sur les redirections `/fonctionnalites`, `/comment-ca-marche` avant toute modification de liens | À faire après V0-1 | Vous |
| V1-10 | Remplacer l'animation retirée par un scénario sans fonction désactivée (post-décision) | Différé | Vous |
| T-1 | Transmettre au produit : écrans et notifications menant aux fonctions bloquées (liste en §6 du rapport P0) | **Prêt à transmettre** | Vous (destinataire) |

## Phase 2 — Pages et UX (d'après K-wireframes-commerciaux-v3.html)
| ID | Action | Fichiers | Dépend de | Cx | Régr. | Validation |
|---|---|---|---|---|---|---|
| V2-1 | Accueil : transformation de la connaissance en démarche éditoriale en premier écran ; « 37 % » secondaire ; trois portes | `components/home/HomeV2.js`, `LegacyHome.js` | Phase 1 fusionnée | M | M | Wireframe validé, puis texte |
| V2-2 | Produit en 5 pôles (Connaissance, Orientation, Conception, Production et contrôle, Pilotage), maturité affichée, orientation limitée à l'existant | `app/produit/page.js`, `lib/produitPages.js` | V2-1 | M | M | Vous |
| V2-3 | Preuves : résultats existants et mécanismes d'abord ; travaux futurs secondaires | `app/preuves/page.js`, `lib/e4Page.js` (E4 inchangé) | `SITE_PREUVES` | M | M | Vous |
| V2-4 | `/consultants-experts` | nouvelle page + drapeau, `lib/siteNav.js`, `app/sitemap.js` | V2-1 | M | M | Vous |
| V2-5 | `/demonstrations` : deux scénarios (consultant, agence), données fictives, aucune génération publique | nouvelle page | contenus fictifs à valider | M | F | Vous |
| V2-6 | `/entreprises` : recrutement de pilotes uniquement | nouvelle page | V4-P | S | F | Vous |
| V2-7 | Navigation « Pour qui » conservée ; pas de signature provisoire dans `title`, `description`, Open Graph | `lib/siteNav.js`, `components/SiteHeader.js` | V2-4…6 | M | M | Vous |
| V2-8 | Formulaire : champ `segment` ; événements Umami sans cookie | `app/contact/*`, `app/api/contact/route.js` | V2-4…6 | M | F | Vous ; mise à jour du registre RGPD |

## Phase 3 — Éditorial et SEO
| ID | Action | Dépend de | Validation |
|---|---|---|---|
| V3-1 | Appliquer le pack de textes aux articles (titres et URLs inchangés) | V1-6, V1-9 | Vous, article par article |
| V3-2 | Maillage et liens internes sur les redirections réelles | V0-1, V1-9 | Vous |
| V3-3 | Trois territoires, neuf sujets (document I §5) | V3-1 | Vous ; sources et auteur par article |
| V3-4 | Bloc auteur/relecture, date de mise à jour, `alt`, BreadcrumbList | décision signature | Vous |

## Phase 4 — Preuves (protocoles : document L)
| ID | Action | Budget estimé | Validation requise |
|---|---|---|---|
| V4-E5 | Réplication d'E4 (140 textes) | IA ≈ 13 € ; ≈ 48 h | Autorisation de génération écrite ; classeur indépendant ; protocole figé et empreinte avant génération |
| V4-P | Pilote : 10 à 20 participants, temps avant/pendant | IA ≈ 150–300 € ; ≈ 70 h | Cohorte, consentements, lancement |
| V4-E6 | Documents professionnels réels | IA ≈ 11 € ; ≈ 50 h | Modèle d'accord écrit ; juriste |
| V4-E7 | Pertinence du raisonnement éditorial, jury de 4 communicants | IA ≈ 25 € ; ≈ 70 h | Recrutement des jurés ; comparateur équitable validé |
| V4-E8 / E9 | Identité ; continuité | ≈ 7 € + 25 h ; ≈ 11 € + 36 h | Avec les mêmes pilotes |

## Phase 5 — Référentiel stratégique (hors développement)
| ID | Action | Validation |
|---|---|---|
| V5-1 | Conception métier du référentiel (séparée) à partir du document M | Vous ; aucun code, aucun moteur |

## Séquence recommandée
V0-1/V0-2 (vous) → relecture et fusion du correctif P0 (CI verte) → saisie du pack en base après avis du juriste → V1-8/V1-9 → en parallèle V4-E5 et recrutement des pilotes → V2-1 à V2-3 → V2-4 à V2-8 → V3 → E6/E7/E8/E9.

## Décisions qui bloquent
1. Relecture du diff P0 et feu vert de fusion/déploiement.
2. Qui saisit les textes en base (vous ou autorisation donnée) ; juriste pour trois pages.
3. Statut des redirections (V0-1) et `ACCESS_MODE` effectif (V0-2).
4. Autorisation de génération pour E5, budget et taux horaire ; profil des jurés.
5. Décision sur le contenu de remplacement de l'animation d'accueil.
