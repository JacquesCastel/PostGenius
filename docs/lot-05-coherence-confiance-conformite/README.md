# Lot 05 — Cohérence, confiance et conformité (audit ; AUCUN mécanisme technique modifié)

Méthode : lecture du texte source des pages (`app/**/page.js`, `lib/planFeatures.js`, `lib/footer-pages.js`, `components/home/*`), rapprochée du code (`lib/plans.js`, `lib/compliance.js`, `lib/leadsText.js`, `lib/coach.js`, `lib/agency.js`, `app/api/*`) et des chantiers phase 2. Les pages dont le texte est **éditable en base** (CGU, confidentialité, mentions, sécurité via `getFooterPage`, accueil historique via `lib/landing.js`, articles) peuvent différer en production : **leur état réel doit être relu en ligne**. Aucun accès au site ni à la base depuis cet environnement.
Limite : « prompt directeur Vercéa » toujours non fourni.

Contenu : `01-registre-des-affirmations.md` (registre, 4 catégories), `02-ecarts-a-transmettre.md` (produit, sécurité, juridique), `03-rapport-go-no-go.md`.
