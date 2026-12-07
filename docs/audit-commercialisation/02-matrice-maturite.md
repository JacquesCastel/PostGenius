# 02 — Matrice de maturité des fonctionnalités

Légende : **Opérationnel** (code complet, testé, parcours vérifié sur le banc), **Partiel** (fonctionne mais avec limites ou dépendances externes non vérifiées), **Expérimental** (derrière un drapeau serveur ou sans validation en production), **Non implémenté**.

Limite de méthode : les publications réelles (LinkedIn, Meta) et les appels IA réels n'ont pas pu être exécutés sur le banc (IA simulée, réseaux non joignables). « Opérationnel » signifie donc « code et tests verts, parcours vérifié avec simulation ».

| Domaine | Fonction | Maturité | Éléments de preuve / réserves |
|---|---|---|---|
| Compte | Inscription, connexion, réinitialisation de mot de passe | Opérationnel | Parcours rejoué. Pas de vérification d'e-mail (A2). |
| Compte | Suppression de compte, export des données | Partiel | Suppression par l'admin et suppression des données LinkedIn seulement (A6). |
| Plans | Essai 14 j, Essentiel / Pro / Agence, quotas | Opérationnel | `lib/plans.js`, tests. Accès ouvert (`ACCESS_MODE=open`). |
| Génération | Génération de posts, mémoire éditoriale, sources | Opérationnel | Moteur éditorial sélectionné par drapeau (EDITORIAL_ENGINE) : variante active en production à confirmer (A13). |
| Génération | Route `/api/generate` | **Défaillant** | Accessible sans authentification (A1). |
| Connaissances | Sources, voix, médias, transcription | Opérationnel | Plafonds par plan. Transcription réelle non testée. |
| Copilote / conseils | Conseiller éditorial | Expérimental | Actif seulement avec EDITORIAL_ADVISOR=1 et mode admin (tous / comptes / off). |
| Performance | Analyses de performance | Expérimental | Drapeaux PERFORMANCE_INSIGHTS(+_ACCOUNTS). |
| Publication | Programmation et publication LinkedIn | Opérationnel (sous réserve) | Planificateur testé ; publication réelle non rejouée. |
| Publication | Instagram / Facebook (texte adapté par IA) | Partiel | Livré en #490, non déployé à ma connaissance ; revue Meta requise. Pas de carrousel ni de Reels. |
| Publication | TikTok | Non implémenté | Décision stratégique : en dernier. |
| Calendrier | Vue mois et semaine, meilleurs créneaux | Opérationnel | Livré en #489 ; rendu non vérifié visuellement par un utilisateur non administrateur. |
| Notifications | Boîte de réception personnelle | Opérationnel | #489, purge à 60 jours. |
| Campagnes | Campagnes (plan Pro et plus) | Partiel | Présentes dans le code et les plans ; couverture de test à compléter. |
| Veille | Concurrents : suivi manuel | Opérationnel | #488, tests. Pas de suivi automatique. |
| Prospects | Leads, scoring, rédaction de réponses | Partiel | Dépend des droits LinkedIn sur les commentaires de page ; conformité à vérifier (voir doc 04). |
| Rapports | Bilan mensuel personnel, équipe agence, rapport client enrichi | Opérationnel | #487, tâches planifiées d'e-mail. |
| Rapports | Statistiques Instagram / Facebook | Partiel | #490 ; captures toutes les 3 h ; dépend de l'approbation Meta. |
| Agence | Multi-clients, équipe, validation client, lecture seule du support | Opérationnel | Isolation par `userId` / `agencyId`, garde sur les routes (annexe A). |
| Administration | Super admin, e-mails, drapeaux | Opérationnel | Garde admin sur les routes concernées. |
| Sécurité | Authentification des routes | Partiel | 235 routes ; une route critique ouverte (A1), reste à revoir avec la liste de l'annexe A. |
| Exploitation | Déploiement, sauvegardes | Partiel | `deploy.sh` et `DEPLOY.md` ; restauration non rejouée (A14), pas de CI (A12). |

## Synthèse
- Cœur LinkedIn (rédiger, programmer, mesurer) : prêt sous réserve de A1 et de la conformité d'engagement.
- Multi-réseaux : bon socle, à déployer et faire approuver chez Meta avant promesse commerciale.
- Copilote et analyses de performance : à ne promettre que si les drapeaux sont actifs en production.
