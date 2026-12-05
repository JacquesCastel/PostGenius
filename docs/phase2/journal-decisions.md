# Phase 2 — Journal des décisions et des modifications

Branche : `claude/funny-goodall-f2dvgs`. Un commit identifiable par chantier. Rien n'est déployé ni modifié en production sans autorisation explicite.

## Contraintes découvertes en cours de route

**C1 — Moteur « gelé » de la démonstration éditoriale.** `scripts/demo-gel-check.mjs` vérifie que `app/api/generate/route.js` et les modules qu'il importe directement (`lib/db.js`, `lib/gating.js`, `lib/session.js`, `lib/usage.js`, etc.) ont exactement les empreintes publiées dans `docs/demo-editoriale/gel-demo-empreintes.md`. Modifier un de ces fichiers rendrait faux l'engagement « texte généré par ce moteur, non modifié ». **Décision : ne modifier aucun de ces fichiers.** Les protections de la phase 2 sont donc posées ailleurs (middleware, `lib/aiGuard.js`, nouveaux modules). Si un jour ces fichiers doivent changer, il faudra décider de republier le gel (donc de régénérer la démonstration) : décision à vous.

**C2 — Règles d'apprentissage gelées.** `lib/editorial/learning.js`, `stats.js` et `autopilot.js` sont verrouillés par `scripts/learning-frozen.test.mjs` (décision du 23 novembre 2026 : « toute modification doit être validée explicitement »). **Décision : ne pas les modifier.** Conséquence : les appels IA du copilote automatique ne sont pas rattachés à un espace dans le registre de consommation (étiquetés `/job/copilote-automatique` depuis le planificateur).

## Chantier A — Sécurisation (commit A1)

| Décision / modification | Détail |
|---|---|
| Génération IA sans session refusée | Le middleware répond 401 à tout POST sur les routes de génération sans session (`lib/aiLimits.js`, `middleware.js`). La route `/api/generate` elle-même n'est pas modifiée (C1). La démonstration publique (`components/DemoEditoriale.js`) n'appelait déjà aucune route IA : elle repose sur des contenus préparés. |
| Limites de débit de génération | 10 requêtes par minute et 100 par jour **par espace** (le client ouvert en mode agence compte comme un espace), réglables : `GEN_LIMIT_PER_MIN`, `GEN_LIMIT_PER_DAY`. Distinctes des quotas commerciaux (non modifiés). Valeurs pilotes provisoires. Compteur en mémoire : valable pour une seule instance (limite connue, A8). |
| Assistant commercial public | Seul appel IA sans compte : conservé, avec plafond global `CHAT_DAILY_LIMIT` (300 messages par jour) en plus de la limite par IP. **À valider** : c'est un assistant d'information, pas de la génération de contenu. |
| `CRON_SECRET` obligatoire en production | `lib/cronAuth.js` : sans secret, la route `/api/cron/publish-due` refuse tout en production. Le démarrage n'échoue pas (un avertissement est journalisé) et le planificateur interne n'est pas concerné. **Action avant déploiement : vérifier si un cron externe appelle cette route** ; si oui, lui donner le secret. Sinon aucun effet. |
| Vérification d'adresse e-mail | Inscription libre uniquement. Nouvelles colonnes `User.emailVerificationRequired` (défaut `false`), `User.emailVerifiedAt`, `User.sessionVersion` et table `EmailVerificationToken`. Comptes existants : non concernés (aucune migration de données). Invitations d'équipe et de test : adresse prouvée par le lien, donc confirmée à la création. Tant que l'adresse n'est pas confirmée : lecture seule (le middleware refuse toute modification hors `/api/auth/*`) et écran de confirmation dans l'application. La durée de l'essai gratuit redémarre à la confirmation (14 jours pleins). Lien valable 48 h, usage unique, confirmé par un POST depuis la page (un scanner d'e-mails n'épuise pas le jeton). Renvoi limité à 3 par heure. **Prérequis : SMTP configuré en production**, sinon les nouveaux inscrits ne reçoivent pas leur lien. |
| Révocation des sessions | Les jetons portent une version (`sv`). `resetPassword` incrémente `User.sessionVersion` : toutes les anciennes sessions cessent de valoir (testé sur le banc : 401 après changement). La vérification se fait côté Node dans `getSessionData` (`lib/sessionToken.js` → `lib/sessionRevocation.js`), avec un cache de 20 s par processus : un jeton révoqué peut donc vivre jusqu'à 20 s dans un autre processus. Les sessions déjà émises (sans version) restent valables jusqu'au premier changement de mot de passe. |

Tests : `scripts/security-phase2.test.mjs` (13 tests) ; suite complète 622 tests, 617 réussis, 5 ignorés, 0 échec ; build OK ; vérifications de bout en bout sur le banc (génération anonyme 401, inscription → lecture seule → confirmation → écriture, lien réutilisé refusé, révocation, cron 401, limite 429 à la 11e requête).

**Reste dans le chantier A** : audit des routes non gardées, qualification des vulnérabilités de dépendances, vérification Stripe / quotas / modes d'accès.

## Chantier E — Instrumentation économique (commit E1)

Voir `docs/phase2/E-instrumentation-economique.md`. Décisions : registre `AiCall` alimenté par le garde central (aucune route modifiée, moteur gelé intact) ; plafond global 20 €/jour (configurable, 0 = désactivé) ; plafond d'agence mensuel préparé et testé, inactif sans valeur, avertissement au démarrage en production ; alertes 50/80/100 % ; refus 503 au-delà de 100 % ; rapport administrateur `GET /api/admin/ai-costs` ; conservation 400 jours et anonymisation à la suppression d'un compte ; en-tête interne `x-vercea-route` ajouté par le middleware pour rattacher les appels à une fonctionnalité. **Effet visible** : à 100 % du budget quotidien, plus aucune fonction IA ne répond jusqu'au lendemain (y compris pour les administrateurs) ; à surveiller pendant la phase pilote.

**Action avant déploiement** : appliquer le schéma (`db push` ajoute les tables `AiCall` et `AiBudgetAlert`, la colonne `Agency.aiMonthlyBudgetEur`, et les colonnes du chantier A).

## Chantier B — Tests d'isolation interclients (commit B)

Voir `docs/phase2/B-rapport-isolation.md`. 2 610 attaques, 0 fuite ; 35 appels d'invites, 0 fuite. Aucun code produit modifié (scripts de test et rapport uniquement). Limites : contrôles positifs incomplets sur 2 types d'appels et sur la publication réseaux ; URL à capacité pour les médias (voulu).
