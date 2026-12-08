# Coordination avec Vercéa New Business (documentation, aucun développement)

**Statut.** Projet indépendant, identité commerciale dédiée : Alex. **Rien n'en est livré dans le site commercial.** Cette branche n'ajoute aucune route, aucun lien, aucun formulaire ni aucune connexion vers lui, et n'expose pas le CRM.

## Routes envisagées (non développées, non liées)

| Route | Fonction envisagée |
|---|---|
| `/prospection/desinscription` | Désinscription d'un prospect de la prospection |
| `/prospection/suppression` | Effacement des données d'un prospect |
| `/prospection/confidentialite` | Information des prospects sur le traitement de leurs données |

## Règles pour la future intégration

1. Aucun lien vers ces routes tant qu'elles ne répondent pas : pas de lien inactif dans le pied de page, la politique de confidentialité ou le formulaire de contact.
2. Le formulaire de contact actuel et la messagerie ne sont pas modifiés ni connectés à Alex dans cette branche ; les demandes passent par `contact@vercea.app` comme aujourd'hui.
3. Les motifs du formulaire (Découvrir Vercéa, Demander une démonstration, Offre Agence, Programme pilote Entreprise, Support, Autre demande) préremplissent seulement le sujet.
4. La politique de confidentialité devra citer le traitement de prospection, ses finalités, sa base légale et les droits des prospects avant la mise en service d'Alex : ce sera une modification distincte, soumise à validation juridique.
5. Les pages de prospection seront non indexées et exclues du sitemap tant que le chantier n'est pas validé.
6. L'effacement et la désinscription doivent s'appliquer aussi aux données déjà transmises à des sous-traitants (CRM, e-mailing) : à prévoir dans le cahier des charges de New Business.
