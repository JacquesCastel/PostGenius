# Liens de suivi : savoir d'où viennent les inscriptions

Ajoutez `utm_source` (obligatoire) et `utm_campaign` (facultatif) à l'adresse que vous partagez. Quand quelqu'un crée un compte, Vercéa enregistre ces deux valeurs sur son compte. Elles s'affichent dans Technique, tableau « Inscriptions par origine du lien (30 jours) », avec le nombre d'abonnés payants pour chaque origine.

## Exemples
| Où vous partagez | Adresse à utiliser |
|---|---|
| Un post LinkedIn de lancement | `https://vercea.app/?utm_source=linkedin&utm_campaign=lancement` |
| Votre signature d'e-mail | `https://vercea.app/?utm_source=signature` |
| Une newsletter | `https://vercea.app/tarifs?utm_source=newsletter&utm_campaign=novembre` |
| Un partenaire ou un ami | `https://vercea.app/?ref=prenom-nom` (`ref` remplace `utm_source`) |
| La page agences | `https://vercea.app/agences?utm_source=linkedin&utm_campaign=agences` |

Règles : minuscules, chiffres, tiret ; 40 caractères au plus (le reste est nettoyé automatiquement). Un lien sans paramètre fonctionne toujours, mais l'inscription apparaît sous « lien sans origine ».

## Ce que le suivi ne fait pas (par choix)
- **Pas de cookie, pas de stockage dans le navigateur.** L'origine est gardée en mémoire pendant la visite. Si la personne recharge la page, ferme l'onglet ou revient un autre jour, elle est perdue : l'inscription est alors comptée « sans origine ».
- Les liens dont l'adresse est ouverte par un rechargement de page (et non un clic interne du site) perdent l'origine ; l'adresse d'inscription elle-même (`/app?utm_source=…`) la conserve.
- Le signal « Ne pas me suivre » du navigateur est respecté pour la mémoire d'une page à l'autre.
- Les inscriptions faites sans lien suivi, ou sur invitation d'équipe sans paramètre, restent « sans origine » : c'est normal.

## À faire côté confidentialité
La politique de confidentialité doit mentionner que l'origine du lien d'inscription (nom du canal et de la campagne) est conservée avec le compte. Phrase proposée, à ajouter à la section « Données collectées » (administration, Pages légales) :
« Si vous arrivez par un lien de campagne, le nom du canal et de la campagne (par exemple « linkedin / lancement ») est conservé avec votre compte pour mesurer l'efficacité de nos actions. »

## Mise en production
Cette modification ajoute deux colonnes à la table des comptes (`signupSource`, `signupCampaign`, vides par défaut) : `./deploy.sh` applique le schéma comme d'habitude.
