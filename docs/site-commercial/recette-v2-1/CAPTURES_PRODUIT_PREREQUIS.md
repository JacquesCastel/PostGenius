# Captures produit avec données fictives : état et prérequis

**État : non réalisées.** Aucune capture n'a été produite, et aucune maquette n'est présentée comme une capture. La page Démonstrations affiche des scénarios préparés, signalés comme tels.

## Pourquoi elles ne sont pas faisables ici

- L'application authentifiée exige une base PostgreSQL ; aucune base n'est disponible dans cet environnement (la base Neon de la préproduction est vide et réservée au site).
- Fabriquer les écrans sans l'application reviendrait à produire des maquettes ; modifier l'application pour les simuler est exclu par la consigne.

## Prérequis pour les réaliser

1. Une instance de l'application **avec sa base**, par exemple une base locale ou une branche Neon dédiée (distincte de `preview` et de la production), schéma poussé (`prisma db push`).
2. Un jeu de **données exclusivement fictives**, saisi par l'interface : un compte Expert (« Camille Roussel »), un compte Agence (« Cap Nord ») avec deux clients (cabinet d'architectes, fabricant de mobilier), les sources fictives de la page Démonstrations (note de mission ; dossier de chantier ; fiche produit « Table Orme »).
3. Des variables d'environnement factices pour l'IA : les captures de la génération exigent une clé fournisseur ; à défaut, seules les captures de la base de connaissances, des recommandations déjà saisies, du calendrier et du contrôle des chiffres sur un texte collé sont possibles.
4. Le parcours à illustrer, dans l'ordre : Connaissance (base de connaissances) → Orientation éditoriale (recommandations) → Identité éditoriale (profil de rédaction) → Production et contrôle (brouillon, chiffres à vérifier, contrôle de forme) → Pilotage (calendrier, validation).
5. Un compte de captures sans aucune donnée réelle, jetable, et une relecture des images (pas de nom, d'e-mail ni d'URL réels).
6. Cartouche de légende « Données fictives » sur chaque image publiée.

## Limites connues

Les recommandations et les brouillons générés dépendent d'un fournisseur d'IA : une capture de génération n'est pas reproductible à l'identique. La relecture indépendante est expérimentale et ne doit pas apparaître comme disponible.
