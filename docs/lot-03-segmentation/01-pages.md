# Pages proposées

Principe : 1 page = 1 univers professionnel ou 1 étape de conversion. `/agences` existe : **enrichie, jamais doublée** (pas de page « Studio »).

| # | Page | URL proposée | Statut | Justification |
|---|---|---|---|---|
| 1 | Consultants et experts | `/consultants-experts` | nouvelle | Univers « Expert » : valoriser une étude/méthode en prises de parole. Aucune page actuelle ne parle à ce profil ; il tombe sur le discours « posts LinkedIn ». |
| 2 | Entreprises et directions de la communication | `/entreprises` | nouvelle | Univers « Business » : valoriser les expertises internes, gouvernance, validation. Aucun plan dédié : cette page renvoie au programme pilote, pas à un prix. |
| 3 | Agences (enrichissement) | `/agences` (inchangée) | existante | Ajouter les sections 1, 2, 5, 7, 8 de la structure commune ; garder validation par lien, équipe, rapport, prix 129 € HT. Univers « Studio ». |
| 4 | Démonstrations | `/demonstrations` | nouvelle | Remplace avantageusement `/demo-editoriale` (prototype noindex, vide) comme point d'entrée ; trois scénarios préparés, sans génération publique. |
| 5 | Programme pilote | `/programme-pilote` | nouvelle | Chemin de conversion Business : qualification puis cohorte (10–20 invités, voir phase 2 G). Évite d'ouvrir une inscription libre. |
| 6 | Cas d'usage | `/cas-d-usage` | nouvelle, **dernière** | Index des cas. Reste vide de preuve tant qu'aucun cas réel n'est autorisé : n'ouvrir qu'avec ≥1 cas réel ou scénario clairement fictif. |

Alternative sobre à arbitrer : fusionner 5 dans 2 et 6 dans 4 tant que les preuves manquent (4 pages au lieu de 6).

## Structure commune (pages 1, 2, 3)
1 Problématique du professionnel · 2 Enjeux et difficultés · 3 Proposition de valeur · 4 Réponse de Vercéa · 5 Fonctionnement en situation concrète · 6 Bénéfices · 7 Preuves disponibles (renvoi `/preuves`, niveaux A–D du Lot 02 ; jamais de preuve inventée) · 8 Réponses aux objections · 9 Parcours de conversion.

## Contenu par page (essentiel)
- **Consultants/experts** : problème = l'étude ou la méthode reste dans un PDF ; difficultés = temps, ton singulier, exactitude des chiffres ; réponse = sources déposées → posts vérifiés (contrôle des chiffres, `/produit/verification`) ; situation = « une étude de 40 pages devient 6 prises de parole » ; objections = « l'IA dilue ma voix », « mes données sont-elles utilisées ? » (renvoi `/securite`) ; conversion = Découverte → essai autonome (plan Essentiel/Pro) si ouvert.
- **Entreprises/directions com** : problème = expertises dispersées, peu de prises de parole ; difficultés = validation, conformité, image ; réponse = espace par porte-parole, validation par lien, journal d'activité, plafonds de coût ; objections = RGPD, sous-traitants (`/privacy-policy`), pas de scoring de prospects (désactivé) ; conversion = qualification → pilote. Ne promettre ni SSO, ni intégration CRM, ni plan Entreprise (inexistants).
- **Agences** : ajouter scénario multi-clients, isolation interclients (2 610 tests, 0 fuite : preuve niveau à qualifier selon Lot 02), objections sur la propriété des contenus.
- **Démonstrations / Programme pilote / Cas d'usage** : voir `02`.

## Composants réutilisables (existants + nouveaux)
Existants : en-tête/pied, `liaisons()`, H1/H2 display, cartes de bloc, CTA, ContactForm. Nouveaux (présentation seule) : `SectionProbleme`, `FrisePasAPas` (situation concrète), `BandeauStatutPreuve` (A–D / « illustration prospective »), `Objections` (accordéon), `ParcoursCTA` (CTA selon segment, porte `data-segment`), `CarteScenario`, `EncartFictif` (« Contenu fictif préparé »). Aucun n'appelle l'IA.

## Dépendances techniques
Un drapeau par page (`SITE_CONSULTANTS`, `SITE_ENTREPRISES`, `SITE_DEMOS`, `SITE_PILOTE`, `SITE_CAS`) dans `pagesOuvertes` / `navEntete` / `pagesPlanDuSite` (lien n'existe que si page ouverte) ; entrées sitemap ; métadonnées ; tests source-string existants à étendre. `/api/contact` : champ facultatif `segment` (aujourd'hui absent) — petite extension, pas de CRM. Aucun fichier gelé touché.

## Wireframes (résumé)
Desktop : hero (H1, sous-titre, CTA primaire du segment) → bandeau problème/enjeux 2 colonnes → proposition + réponse → frise « situation concrète » 3–4 étapes → bénéfices 3 cartes → preuves (statut A–D) → objections → CTA final + formulaire. Mobile : une colonne, CTA collant en bas, frise verticale, objections repliées. Détail visuel dans l'artifact.
