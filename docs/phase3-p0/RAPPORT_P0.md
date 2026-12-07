# Correctif P0 — promesses de fonctions désactivées (rapport de diff)

Branche : `claude/p0-promesses-desactivees-*` (base : `main` @ 50b613d). Non fusionnée, non déployée. Aucune modification de base de production, de tarif, de quota, de moteur éditorial, de fichier gelé ni de logique de route API.

## 1. Principe
`lead_scoring`, `comment_reply_ai` et `auto_engagement` sont coupées par `lib/compliance.js` (registre vide). Toute surface PUBLIQUE qui les promet est retirée ou remplacée par une capacité vérifiée dans le code :
| Capacité de remplacement | Preuve dans le code |
|---|---|
| Contacts ajoutés à la main, statut, notes, filtres, export CSV | `app/api/leads` (POST/PATCH/DELETE, hors passerelle), `components/LeadsView.js` (export `leads.csv`) |
| Réponse manuelle sous un commentaire d'un post publié depuis Vercéa | `app/api/linkedin/comments/route.js` POST (hors passerelle) |
| Compteurs de commentaires et réactions dans les statistiques | déjà décrits, inchangés |
Non retenus comme arguments : l'alerte de commentaire de page (n'est émise que par `notifyNewLeads`, appelée seulement si `captureLeads` crée un lead : silencieuse tant que la capture est coupée), le journal d'interactions (alimenté par l'engagement, coupé), les suggestions de réponse (coupées).

## 2. Fichiers modifiés (8) + 1 test
- `lib/planFeatures.js` : ligne « base de leads… noté par l'IA » → « Base de contacts : ajout à la main, statut, notes, filtres et export CSV » (toutes offres) ; « Page entreprise : publication, alertes de commentaires, leads » → « publication et statistiques de page ». Alimente `/tarifs` et l'écran d'abonnement.
- `components/home/LegacyHome.js` : carte « Leads et matching » → « Suivi de vos contacts » ; section « En 40 secondes » (BrandMotion) retirée, import supprimé.
- `app/motion/page.js` : `notFound()` provisoire (la page était publique, `noindex`). Composant `BrandMotion` conservé.
- `app/fonctionnalites/page.js` : description meta, pastilles « Retours » / « Contacts », bloc Interactions → « Retours sur vos posts », bloc Leads → « Suivi de contacts », maquette (statuts au lieu de notes IA), retrait de « commentaires de page » dans les notifications d'équipe.
- `app/comment-ca-marche/page.js` : étape « Suivez les retours réels » sans alerte, base de leads ni suggestions.
- `lib/landing.js` : FAQ « Mes posts seront-ils publiés sans mon accord ? » reformulée (validation / sans validation / option de publication autonome désactivée par défaut).
- `lib/footer-pages.js` (valeurs par défaut de la page Sécurité) : puce « Rien n'est publié sans une action… » reformulée ; puce « Pour noter un contact… » retirée.
- `app/api/chat/route.js` : texte du prompt de l'assistant public uniquement (leads, alertes, pilote automatique, offres, sécurité) ; interdits explicites ajoutés (« Ne dis pas que… »). Aucune ligne de logique modifiée (test dédié).
- `scripts/promesses-desactivees.test.mjs` (nouveau, 10 tests).

## 3. Reformulation de la publication autonome
Avant : « Ou laissez le pilote automatique gérer de bout en bout » / « Rien n'est publié sans une action de votre part » / « aucune publication sans l'action de l'utilisateur ».
Après : l'utilisateur décide si chaque post attend sa validation ; sans validation, les posts programmés partent seuls à leur créneau ; le copilote ne programme jamais de lui-même sauf option de publication autonome (opt-in, désactivée par défaut, seuil de confiance fixé par l'utilisateur ; indisponible pour les comptes clients gérés par une agence, d'après `lib/editorial/autopilot.js` et `app/api/profile/route.js`).

## 4. Tests
`node --test scripts/*.test.mjs` : 671 tests, 666 passent, 0 échec (5 ignorés comme avant). Syntaxe JSX des 7 fichiers vérifiée avec esbuild. Build Next.js complet non exécuté ici (pas d'environnement de production) : à lancer par la CI avant fusion.

## 5. Volontairement NON modifié (vérification technique et juridique requise)
- Textes sur le traitement des données : `lib/footer-pages.js` (Confidentialité par défaut, puce « Commentateurs de votre page… avec la note »), `app/privacy-policy/page.js` (anglais, §« Comments received… leads list »), `lib/leadsText.js`. Ils décrivent des traitements aujourd'hui inactifs ; contradiction entre « nom transmis à l'IA » (Confidentialité en base) et « jamais son nom » (Sécurité) à trancher techniquement (`lib/qualification.js`, `app/api/leads/score`) puis juridiquement.
- Pages en base (contenus éditables) et articles : voir `PACK_TEXTES_BASE.md` (propositions, aucune écriture).

## 6. À transmettre au chantier produit (écrans et notifications menant aux fonctions bloquées)
Écrans : `components/LeadsView.js` (note IA, approche, étape ICP), `components/app/ShellV2.js`, `app/app/page.js` (étape « Leads » à l'onboarding, comparatif d'offres), « Interagir » (`components/ShareView.js` l.205, `components/AgencyExtras.js` l.48), bouton de suggestion de réponse. Notifications et e-mails : `lib/leadsMail.js`, `lib/pageComments.js` (`new_leads`, push `/app?view=leads`), `lib/emailKinds.js`, `lib/teamEmails.js`, `lib/adminMail*.js`, `lib/aiPricing.js`, `lib/profileCompanion.js`, `lib/qualification.js`. Comportement actuel : les routes répondent 403 `feature_disabled` ; l'utilisateur peut donc voir des boutons qui échouent.

## 7. Risques résiduels
- Un utilisateur existant ayant déjà des leads automatiques les conserve en base ; aucun message ne l'informe du changement.
- `/motion` renvoie 404 : tout lien externe vers cette page casse.
- Les articles du blog (en base) continuent de promettre les fonctions jusqu'à saisie du pack de textes.

## 8. Preuve que le test détecte le problème
Le nouveau test exécuté sur le code de `main` (sans les modifications) : 7 échecs ; avec le correctif : 0 échec.
