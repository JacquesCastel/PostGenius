# Chantier C — Registre des traitements de données personnelles (projet)

Date : 2026-12-05. Brouillon établi à partir du code, **à valider** par le responsable de traitement (Wharf SARL) et, pour le texte juridique, par un professionnel. Vercéa agit en responsable de traitement pour les comptes ; pour les contenus et contacts des clients d'une agence, l'agence est responsable et Vercéa sous-traitant (à formaliser dans les CGV).

## 1. Traitements
| # | Traitement | Finalité | Données | Personnes | Base légale (proposée) | Conservation |
|---|---|---|---|---|---|---|
| T1 | Compte et authentification | Accès au service | e-mail, nom, mot de passe haché, version de session, état de confirmation d'e-mail | utilisateurs | contrat | vie du compte puis 30 jours après clôture |
| T2 | Profil éditorial | Personnaliser les contenus | titre, expertise, ton, cible, sources, notes vocales / transcriptions, médias | utilisateurs, clients d'agence | contrat | vie du compte |
| T3 | Génération de contenus | Produire posts et images | contenus du T2 transmis à l'IA | idem | contrat | non conservé chez le fournisseur au-delà de leur politique (à confirmer) |
| T4 | Publication et statistiques | Publier sur LinkedIn (et Meta) | jetons chiffrés, identifiants de comptes, posts, mesures | utilisateurs | contrat | jetons : expiration ≈ 60 jours, effacés à la déconnexion |
| T5 | Facturation | Abonnement | identifiant client Stripe, statut, période | abonnés | contrat / obligation légale | selon obligations comptables (10 ans pour les pièces) |
| T6 | Commentaires reçus et leads | Alertes, base de contacts | nom, poste, texte d'un commentaire (tiers), contacts saisis à la main | tiers | intérêt légitime — **désactivé par défaut (chantier C)** | profil 24 h, commentaire 48 h ; leads manuels jusqu'à suppression |
| T7 | Registre de consommation IA | Maîtrise des coûts, pilotage | identifiant d'espace, fonctionnalité, jetons, coût estimé (aucun contenu) | utilisateurs | intérêt légitime | 400 jours, anonymisé à la suppression du compte |
| T8 | Messagerie | E-mails transactionnels et d'engagement | e-mail, préférences | utilisateurs | contrat / consentement pour l'engagement | vie du compte ; désinscription en un clic |
| T9 | Indicateurs d'entonnoir pilote (chantier G) | Mesurer l'activation | événements pseudonymisés | utilisateurs pilotes | intérêt légitime | 400 jours |
| T10 | Mesure d'audience du site | Fréquentation | données Umami | visiteurs | intérêt légitime / consentement selon configuration | selon Umami |

## 2. Sous-traitants et transferts
| Sous-traitant | Rôle | Données | Localisation / transfert | Dans la politique publique ? |
|---|---|---|---|---|
| Hetzner | Hébergement, fichiers | tout, hors base | Allemagne (UE) | oui |
| Neon | Base de données | tout | UE | oui |
| Anthropic | Texte (génération, conseils, notation) | contenus T2, T6 | États-Unis — **clauses contractuelles types à vérifier** | oui |
| OpenAI | Images, transcription | médias, invites | États-Unis — idem | oui |
| remove.bg | Détourage d'images | images transmises | **à vérifier** (éditeur européen, traitement hors UE possible) | **non — à ajouter** |
| Brevo (SMTP) | E-mails | e-mail, contenu des messages | UE | oui |
| Stripe | Paiement | identifiants de paiement | UE / États-Unis | **non — à ajouter** |
| LinkedIn | Publication, statistiques | contenus, jetons | selon LinkedIn | oui |
| Meta | Publication, statistiques | contenus, jetons | États-Unis | **non — à ajouter dès activation** |
| Umami | Audience | visites | Umami Cloud (UE/US à confirmer) | **non — à ajouter** |

À faire par vous : signer ou vérifier les accords de sous-traitance (DPA) avec chacun ; confirmer les garanties pour les transferts hors UE ; compléter les mentions légales (A7).

## 3. Droits des personnes
Export et suppression en libre-service : livrés en phase 2 (voir journal) : `GET /api/account/export` et `DELETE /api/account`. Procédure d'exercice pour les tiers (commentateurs) : effacement automatique en 24 h / 48 h ; demande à adresser au contact de confidentialité.

## 4. Mesures de sécurité (rappel)
Isolation par espace testée (rapport B), jetons LinkedIn chiffrés, sessions révocables, plafonds de dépense IA, journal sans contenu.
