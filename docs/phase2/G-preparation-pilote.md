# Chantier G — Préparation du pilote

Date : 2026-12-05. Préparation seulement : **aucun pilote n'est lancé, rien n'est déployé.** Le lancement du pilote et la mise en production sont une décision distincte.

## 1. Accès sur invitation, isolé et limité
| Exigence | Mécanisme (existant ou phase 2) | État |
|---|---|---|
| Inscription fermée au public | Interrupteur d'exploitation `signupsClosed` (Administration) : plus d'inscription ouverte, les invitations continuent | existant, **à activer au déploiement** |
| Invitation nominative | Invitations de test (lien à usage unique, valable 14 jours, e-mail imposé) ; accès offert à l'offre Pro pendant 14 jours | existant |
| Adresse e-mail prouvée | Le lien d'invitation prouve l'adresse : compte créé confirmé | phase 2 (A) |
| Espaces isolés | Un compte individuel par participant ; isolation interclients testée : 2 610 attaques, 0 fuite | phase 2 (B) |
| Génération limitée | 10 requêtes/minute, 100/jour par espace ; distinctes des quotas commerciaux | phase 2 (A) |
| Dépense limitée | Plafond global 20 €/jour, alertes 50/80/100 % ; plafond d'agence préparé (inactif tant que non fixé) | phase 2 (E) |
| Fonctions à risque coupées | Notation de prospects, réponses générées aux commentaires de tiers, engagement sur posts de tiers : désactivés | phase 2 (C) |
| Supervision | Support en lecture seule ; relevé de production ; coûts par espace | phase 2 (D, E) |
| Droits des personnes | Export et suppression de compte en libre-service | phase 2 (C) |
| Taille de la cohorte | Pas de plafond technique : **limité par le nombre d'invitations envoyées** (décision humaine). Proposition : 10 à 20 participants au départ | à décider |

Pas de nouveau module : tout repose sur l'existant.

## 2. Indicateurs d'entonnoir (sans nouveau suivi)
`GET /api/admin/pilot-metrics[?since=AAAA-MM-JJ]` (administrateurs, lecture seule), calculé à partir de données déjà enregistrées. **Pseudonymisé** : pas d'e-mail ni de nom, pseudonyme = condensat salé de l'identifiant (`PILOT_PSEUDO_SALT`, sinon `AUTH_SECRET`). Cohorte = comptes créés par invitation.

| Indicateur | Définition |
|---|---|
| Activation | au moins un post créé |
| Délai avant première valeur | heures entre l'inscription et le premier post créé (et le premier publié) |
| Campagnes créées | nombre de campagnes |
| Validations | posts passés à « programmé » ou « publié » |
| Fréquence d'usage | jours actifs / jours écoulés |
| Rétention J7 / J14 | au moins un jour actif 7 / 14 jours après l'inscription (mesurable seulement si le délai est écoulé) |
| Coût IA par participant | total, médiane, 90e centile (estimation, voir chantier E) |

Limites : définitions figées dans `lib/pilotMetrics.js` ; un « jour actif » est l'ouverture de l'application avec une session (pas une action de valeur) ; petite cohorte, donc taux à lire avec prudence ; la satisfaction et l'intention d'achat ne sont pas mesurées (entretiens à prévoir, hors outil).

Traitement de données : à ajouter au registre (T9 du chantier C) : finalité « mesurer l'activation du pilote », données dérivées sans contenu, conservation alignée sur le journal d'activité (13 mois), accès réservé aux administrateurs.

## 3. Avant d'inviter la première personne (liste de contrôle)
1. Lancer `scripts/prod-survey.sh` et vérifier : clé Stripe présente, `CRON_SECRET` défini, SMTP défini, sauvegardes récentes.
2. Valider le déploiement de la phase 2 (décision à part) ; appliquer le schéma (`db push` ajoute tables et colonnes nullables).
3. Activer `signupsClosed`.
4. Compléter les mentions légales et la politique de confidentialité (A7 ; sous-traitants et fonctions désactivées).
5. Annoncer clairement aux participants ce qui est **non testé en conditions réelles** (Meta, certaines statistiques LinkedIn) et que les fonctions de prospects ne sont pas proposées.
