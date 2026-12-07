# Écarts à transmettre (aucun correctif appliqué)

## Chantier produit
1. Retirer de `lib/planFeatures.js` (utilisé par `/tarifs` **et** l'application) les lignes leads/interactions, ou les conditionner à `featureEnabled(...)` : décision unique qui corrige `/tarifs` automatiquement. À arbitrer : afficher « sous réserve de validation » plutôt que retirer.
2. `/fonctionnalites` (≈ 49 ko, texte codé en dur) : retirer ou conditionner les sections Interactions et Leads et la phrase du méta description (« base de leads ») ; idem `/comment-ca-marche` (A4), accueil historique `LegacyHome`/`lib/landing.js` (à relire : texte éditable).
3. Harmoniser la phrase « rien n'est publié sans votre action » avec le pilote automatique (A5).
4. Test à ajouter : « aucune page publique ne cite une fonction dont `featureEnabled` est faux » (liste de mots-clés : leads notés, répondre aux commentaires, réagir à n'importe quel post).
5. Pages à texte éditable : fournir un export des versions **réellement en base** (CGU, confidentialité, mentions, sécurité, accueil).

## Chantier sécurité
6. Contrôle texte↔code de chaque durée citée sur `/securite` (session 30 j, jeton ≈ 60 j, réinitialisation 1 h, support 2 h) : transformer en test source-string.
7. Confirmer région réelle de la base Neon et lieu de stockage des images.
8. Signer les DPA des sous-traitants (action Wharf SARL) avant d'ouvrir à des tiers.

## À valider par un juriste (non tranché ici)
9. CGU §6 (mensuel/annuel, lieu des tarifs), compétence des tribunaux, responsable de traitement, durée de conservation après clôture, transferts hors UE (Anthropic/OpenAI), base légale de la mesure d'audience, mentions légales complètes.
10. Formulation relative aux marques et API LinkedIn ; usage du mot « officielle » (API) : valable tant que l'application reste approuvée.
11. Mentions d'absence de garantie (« test non scientifique », « ne promet pas de portée ») : adéquation avec le droit de la consommation / pratiques commerciales trompeuses.
