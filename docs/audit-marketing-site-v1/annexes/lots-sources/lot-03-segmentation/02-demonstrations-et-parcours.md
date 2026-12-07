# Démonstrations, parcours, mesure, maillage

## Trois scénarios (contenu fictif préparé, jamais de génération publique)
Chaque scénario = captures/texte **préparés à l'avance**, bandeau « Contenu fictif », et par étape une étiquette **Disponible aujourd'hui** ou **Illustration prospective**.
1. **Un consultant valorise une étude** — étude fictive (« Baromètre fictif de la logistique urbaine ») → extraction des chiffres → contrôle des chiffres → 3 posts → planning. Disponible : sources, génération, vérification des chiffres, programmation. Prospectif : tout ce qui dépasse (ex. suivi d'une série multi-études).
2. **Une agence accompagne plusieurs clients** — 3 clients fictifs → espaces isolés → validation par lien privé → rapport mensuel. Disponible : espaces clients, lien de validation, rapport. Prospectif : tableau de bord comparatif multi-clients s'il n'existe pas.
3. **Une entreprise industrielle valorise ses expertises** — 3 experts internes fictifs → thèmes → relecture → publication par porte-parole. Disponible : comptes individuels, validation. Prospectif : gouvernance multi-porte-paroles centralisée (à confirmer au Lot Produit).
Contrôle avant publication : vérifier chaque étiquette contre le code ; aucune donnée client réelle sans autorisation écrite.

## Parcours
- **Expert** : page segment → Démonstrations (scénario 1) → `/preuves` → essai autonome `/app` (si accès ouvert) ou `/contact`.
- **Studio** : `/agences` → Démonstrations (scénario 2) → demande de démonstration accompagnée (`/contact?segment=studio`) → expérimentation accompagnée (essai 14 j).
- **Business** : `/entreprises` → Démonstrations (scénario 3) → questionnaire de qualification → `/programme-pilote` (invitation nominative, accès Pro 14 j, phase 2 G).

## Événements de mesure (sans CRM ni agent commercial)
S'appuyer sur l'existant : Umami (sans cookie, DNT/GPC respectés), `SiteVisit` (source, utm), attribution `lib/attribution.js`. Aujourd'hui seules les pages vues sont mesurées. À ajouter (événements Umami `umami.track`, sans donnée personnelle) :
`cta_segment_click{segment,page}` · `demo_scenario_view{scenario}` · `demo_scenario_complete{scenario}` · `contact_submit{segment}` (côté serveur à la réponse OK de `/api/contact`) · `pilot_request_submit` · `trial_start{segment}` (inscription, via utm/segment mémorisé) · `proof_click{niveau}`. Lecture : entonnoir par segment dans Umami + `pilot-metrics` pour la cohorte. Pas de volume cible inventé : seuils à fixer après 1 mois de mesure réelle. Registre RGPD : ajouter la finalité « mesure d'audience des parcours ».

## Maillage interne
Accueil → 3 portes segment (Expert/Studio/Business). Chaque page segment → Produit, Méthode, Vérification, Preuves, Tarifs (Business : pilote), Démonstrations, 1 article de blog lié (Lot 04). Démonstrations ↔ segments ↔ Preuves. Pilote ← Entreprises, Démonstrations, Contact. Cas d'usage ← Démonstrations, Preuves. Pied de page : colonne « Pour qui » (apparaît par drapeau). Navigation d'en-tête : pas d'ajout de 5 liens ; un menu « Pour qui » unique (arbitrage A3).
