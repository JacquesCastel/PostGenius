# Registre des affirmations commerciales significatives

Catégories : **1** vérifiée et publiable · **2** publiable sous réserve de reformulation · **3** non démontrée · **4** inexacte ou obsolète.
Flag = dépendance à un interrupteur (`SITE_*`, `COMPLIANCE_FEATURES`, réglage admin). Test = test automatisé existant (`scripts/*.test.mjs`) ; « — » = aucun test repéré.

## A. Affirmations de catégorie 4 (inexactes aujourd'hui) — blocantes
| # | Page / formulation | Mécanisme | Source technique | État réel | Flag | Test | Décision |
|---|---|---|---|---|---|---|---|
| A1 | `/tarifs` (comparatif) : « Base de leads et matching… noté par l'IA (… automatique depuis les commentaires de page) » ; « Page entreprise : publication, alertes de commentaires, leads » (`lib/planFeatures.js`) | Notation de prospects, capture automatique des commentateurs | `lib/compliance.js` `lead_scoring` (capture coupée aussi) ; registre vide `lib/complianceRegistry.js` | **Désactivé** tant que LinkedIn n'a pas confirmé par écrit | `COMPLIANCE_FEATURES` + registre | tests compliance (phase 2 C) | Retirer ou marquer « bientôt, sous réserve » — **décision produit/juridique** |
| A2 | `/fonctionnalites` section « Leads » : « Vos commentateurs deviennent des leads, comparés à votre client idéal… » ; liste « Leads » dans le schéma | idem | idem | idem : promesse non tenable | idem | — | Retirer de la page ou « non disponible actuellement » |
| A3 | `/fonctionnalites` section « Interactions » : « commentez et réagissez à n'importe quel post LinkedIn » ; `/tarifs` « Interactions LinkedIn (commenter, réagir) » ; `/fonctionnalites` « Partager vers Vercéa : commenter… » | Engagement sur posts de tiers | `lib/compliance.js` `auto_engagement` (route `/api/linkedin/engage` bloquée) | **Désactivé** | idem | — | Retirer / reformuler |
| A4 | `/comment-ca-marche` : « Commentez et répondez à votre réseau depuis l'écran Interagir, avec des suggestions écrites dans votre voix » | Suggestions de réponses | `comment_reply_ai` (route `/api/linkedin/comments/suggest`) | **Désactivé** | idem | — | Retirer / reformuler |
| A5 | `/securite` (texte par défaut) : « Rien n'est publié sans une action de votre part » ; `/produit` : « …validée » vs `/produit/methode` : « si vous activez le pilote automatique, la meilleure recommandation est programmée sans validation » | Pilote automatique | `lib/editorial/autopilot.js` (gelé) | Vrai **sauf** pilote activé (désactivé par défaut) : contradiction interne | réglage utilisateur | — | Reformuler : « sauf si vous activez le pilote automatique » partout |
| A6 | CGU §6 : « tarifs affichés sur la page d'accueil… abonnement mensuel » | Tarifs | `app/tarifs`, offre annuelle (9 mois payés, `lib/plans.js`) ; route Stripe `interval=year` | Tarifs sur `/tarifs` ; **offre annuelle existe** : CGU ne la mentionne pas | texte éditable | — | Corriger la CGU (validation juridique) |
| A7 | Textes par défaut : « [À COMPLÉTER : ville du siège] », « [À COMPLÉTER : raison sociale] » (CGU, confidentialité) | — | `lib/footer-pages.js` | Espaces réservés visibles si la base n'a pas de version éditée ; **à relire en ligne** | texte éditable | — | Contrôler en production ; bloquant si présent |

## B. Catégorie 2 (reformuler) 
| # | Page / formulation | Mécanisme | Source | État réel | Limites | Décision |
|---|---|---|---|---|---|---|
| B1 | `/tarifs` « 14 jours d'essai gratuit, sans carte bancaire » | Essai géré par l'application (pas d'essai Stripe) | `lib/plans.js` `TRIAL_DAYS`, `app/api/stripe/checkout` (aucun `trial_period`) | Cohérent ; **mais** accès actuellement piloté par `ACCESS_MODE` (bêta fermée vs ouvert) | Le texte change selon le mode (`pick`) | Publiable ; vérifier le mode en production |
| B2 | `/tarifs` « Posts illimités » (Pro, Agence) | Quota | `PLANS.pro.postsPerMonth=null` ; astérisque « usage individuel raisonnable » ; CGU §4 | Vrai avec réserve affichée ; plafonds techniques de génération (10/min, 100/jour) **non cités** | Quotas IA internes (phase 2 A) | Ajouter la mention des limites techniques |
| B3 | « Support prioritaire » (Agence) | — | `planFeatures.js` | Pas de définition ni de délai | Aucun SLA | Reformuler ou définir (délais) |
| B4 | `/produit` « Un chiffre absent de vos informations est signalé » ; homepage idem | Contrôle des chiffres | `lib/figureCheck.js` ; E4 | Vrai ; limites déjà écrites sur `/produit/verification` (ne vérifie ni noms, citations, études) ; **max 6 chiffres** vérifiés (`MOTS.maxChiffres`) | Test E4 non scientifique | Publiable ; garder les limites visibles |
| B5 | Homepage « Il lit vos posts… Il ne programme ni ne publie » (MCP) | Accès assistants IA | instruction serveur MCP ; `app/api/mcp` | Exact (brouillons seulement) | Clé API = accès au compte | Publiable ; lier `/securite` |
| B6 | « Hébergé en Europe : Hetzner Allemagne, Neon Francfort » | Hébergement | `lib/footer-pages.js` ; `docs/phase2` | Dépend de la configuration réelle (non vérifiable ici) ; images stockées sur Hetzner | Sous-traitants IA (Anthropic, OpenAI) : **transferts hors UE possibles** | Confirmer région Neon ; mentionner transferts (validation juridique) |
| B7 | `/agences` « chaque client est un compte à part », cloisonnement | Isolation interclients | tests d'isolation phase 2 B (2 610 attaques, 0 fuite) ; `lib/agency.js` | Vrai selon tests ; le chiffre « 2 610 » n'est pas affiché sur le site (bien) | Test interne, pas un audit externe | Publiable sans chiffre, ou avec statut de preuve (Lot 02) |
| B8 | Articles de blog (voir Lot 04 : leads, commentaires, MCP, « en 5 minutes », « multiplie la portée ») | divers | `docs/lot-04…` | non relus en base | — | Retouches ciblées après validation |
| B9 | `/fonctionnalites` « Apprend de vos choix » (copilote) ; « s'affine avec le temps » | Apprentissage éditorial | `lib/editorial/learning.js` (gelé) | Existe ; effet **non démontré** (pas de test publié) | — | Reformuler « tient compte de vos choix » |

## C. Catégorie 3 (non démontrée)
| # | Formulation | Pourquoi | Décision |
|---|---|---|---|
| C1 | « À votre voix » / « rédaction à votre voix » (produit, accueil) | Fidélité de voix non mesurée (preuves P5/P6 non publiées, Lot 02) | Qualifier : « selon votre profil et vos sources » ou publier une preuve |
| C2 | Coach « ce qui marche chez vous » | Existe (min. 8 posts, confiance affichée) mais pas de preuve d'utilité | Conserver avec limites déjà écrites |
| C3 | « Publication… sans mot de passe LinkedIn » | Vrai (OAuth), mais **autorisations de la plateforme** : réponse LinkedIn sur les produits approuvés non reçue | Conserver ; ne rien ajouter tant que non confirmé |

## D. Catégorie 1 (vérifiées, publiables)
| # | Formulation | Source | Test |
|---|---|---|---|
| D1 | Prix 19/49/129 € HT/mois ; 25 clients, 5 utilisateurs (Agence) ; quotas sources/images/dictée | `lib/plans.js` = source unique utilisée par `/tarifs` | tests plans |
| D2 | « Le contrôle de forme est une note sur 100 à règles fixes, même texte même note » | `lib/score.js`, `/scoring` honnête sur ses limites | tests score |
| D3 | « Coach : rien avant 8 posts mesurés » | `lib/coach.js` `MIN_MEASURED=8` | tests coach |
| D4 | « Dictée : l'enregistrement n'est pas conservé, seul le texte gardé l'est » | confidentialité + route transcribe | à confirmer par test |
| D5 | « Pas de SOC 2 / ISO 27001 » | texte franc | — |
| D6 | Export et suppression de compte ; « Supprimer mes données LinkedIn » | `app/api/account/export`, `app/api/linkedin/delete-data` | tests phase 2 C |
| D7 | Données des commentateurs effacées en 24/48 h | `lib/leads.js` (suppression à `COMMENT_TTL_MS`) | tests |
| D8 | Jetons LinkedIn chiffrés AES-256, session 30 jours, lien de réinitialisation 1 h, support lecture seule 2 h | `/securite` ; phase 2 A/D | tests partiels : **un contrôle texte↔code reste à faire pour chaque durée** |
| D9 | Test E4 (70 posts, 10 sujets, 10 nov. 2026), protocole figé, empreintes, limites | `/preuves/test-e4`, `docs/e4-chiffres` | `e4-blog.test.mjs` |
| D10 | Exemples marqués « Exemple fictif » (accueil : « 37 % » signalé) | `HomeV2` | présent |

## Points de vigilance demandés — synthèse
| Sujet | Verdict |
|---|---|
| Moteur éditorial | Promesses prudentes ; « apprend/à votre voix » non démontré (B9, C1) |
| Faits et chiffres | OK avec limites affichées (B4) |
| Scoring des contenus | OK (D2). Attention : **« scoring de leads » ≠ contrôle de forme** : la confusion des deux est un risque de formulation |
| Séparation des espaces | Étayée par tests (B7) |
| Confidentialité, sous-traitants | Mis à jour (#493) ; transferts hors UE et DPA non signés (B6) |
| Stockage/traitement des documents | Sources en base ; images sur Hetzner ; durée de conservation 30 j après clôture : cohérent avec confidentialité par défaut — à relire en ligne |
| Export/suppression | Disponibles (D6) |
| Publication réseaux sociaux | Seul LinkedIn est promis (routes Meta présentes mais non annoncées : bien) |
| Autorisations des plateformes | Réponse écrite de LinkedIn **attendue** (A1–A4) |
| Tarifs/quotas/abonnement | Cohérents avec `plans.js` ; CGU en écart (A6) |
| Fonctionnalités désactivées | **A1–A4 : promesses encore publiées** |
