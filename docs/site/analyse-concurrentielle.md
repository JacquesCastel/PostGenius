# Analyse concurrentielle de Vercéa

*Rédigée le 12 décembre 2026, en complément de l'annexe C du dossier de commercialisation (`dossier-global-commercialisation.md`).*

**Limites à lire d'abord.** Cette analyse repose sur des recherches web : beaucoup de sources sont des blogs d'éditeurs concurrents (donc orientés), les prix se contredisent d'une source à l'autre et je n'ai pas ouvert les pages tarifs officielles. Tous les chiffres sont à confirmer sur les pages des éditeurs avant d'être utilisés dans une communication. Aucun concurrent n'a été testé. Les règles de LinkedIn citées ci-dessous sont rappelées de mémoire et à relire dans son contrat d'utilisation.

## 1. Les concurrents

| Outil | Ce qu'il fait | Prix relevés | Faiblesses signalées |
|---|---|---|---|
| **Taplio** | Écriture IA, programmation, statistiques, bibliothèque de posts viraux, engagement et prospection (messages et demandes de connexion automatisés en offre haute). | 39 / 69 / 199 $ par mois (32 / 49 / 149 $ en annuel). Essai de 7 jours. | IA gérée par crédits (l'offre d'entrée n'en inclut pas selon un comparatif). Orienté prospection, uniquement LinkedIn, en anglais. Prospection automatisée contraire aux règles de LinkedIn. |
| **Supergrow** | Écriture IA « à votre voix » à partir de questions, programmation. | Environ 19 à 39 $ par mois. | Génère de l'engagement sans dire quoi en faire (avis de comparatifs). |
| **AuthoredUp** | Éditeur de mise en forme et aperçu des posts LinkedIn, extension Chrome. | 19,95 $ par mois. | Ne rédige pas. Chrome uniquement, pas de mobile. |
| **Metricool** | Planification multi-réseaux (Instagram, LinkedIn, TikTok…) et statistiques, facturés par marque. | Environ 16 € (5 marques) à 43 € (15 marques) par mois en annuel. | Généraliste : peu d'écriture assistée. Place de LinkedIn dans les offres gratuites incertaine selon les sources. |
| **Buffer** | Planification multi-réseaux, facturée par canal, carrousels et PDF compris. | Non relevé. | Ni IA spécialisée LinkedIn, ni idées éditoriales. |
| **MagicPost, RedactAI** (France) | Générateurs de posts LinkedIn ; RedactAI mise sur « un post qui vous ressemble ». | RedactAI : à partir de 19,90 $ par mois. | Sources surtout écrites par les éditeurs eux-mêmes ; peu d'avis indépendants. |

Non documentés (aucune information fiable trouvée) : Kalidoo, Publer, Postiz. À chercher séparément.

## 2. Où Vercéa se positionne

- **Prix** : 19 / 49 / 129 € par mois ; posts illimités en Pro et Agence. Taplio est plus cher et fonctionne par crédits ; Metricool est moins cher mais n'écrit pas.
- **Un seul outil, du sujet à la mesure** : idées proposées par le copilote, écriture adaptée à chaque canal (LinkedIn profil ou page ; Instagram : post, story, réel), relecture avec contrôle de la forme, programmation, statistiques. Chez la plupart des concurrents, ces étapes sont réparties sur plusieurs outils.
- **Français, indépendants, dirigeants et agences** : mode Agence avec plusieurs clients.
- **Écriture depuis des sources variées** : lien, document, dictée, vidéo ou audio.
- **Conformité par construction** : la publication passe par l'API officielle de LinkedIn. Aucune automatisation de messages ni de demandes de connexion. Les fonctions dont la conformité n'est pas démontrée (qualification de prospects, réponses aux commentaires de tiers, engagement automatique) sont désactivées par défaut (`lib/compliance.js`) et ne se réactivent qu'avec une validation documentée.

## 3. Où Vercéa est en retard

- Pas de Facebook ni de TikTok (Metricool et Buffer en couvrent davantage).
- Instagram dépend de la validation de l'application par Meta : tant qu'elle n'est pas obtenue, seuls les comptes testeurs peuvent publier.
- Pas de bibliothèque de posts viraux (Taplio).
- Pas d'extension Chrome pour écrire directement dans LinkedIn (AuthoredUp).
- Notoriété et nombre d'avis en ligne très inférieurs à Taplio et Metricool.

**Ce qui n'est pas un retard.** L'absence de prospection automatisée est un choix : LinkedIn interdit, dans son contrat d'utilisation, les robots et automatismes qui envoient des messages ou des demandes de connexion. Les outils qui le font exposent le compte de leurs utilisateurs à des restrictions. C'est un argument pour les clients prudents (dirigeants, agences, grandes entreprises).

## 4. Recommandations

1. **Message principal** : « Du bon sujet au post publié sur LinkedIn et Instagram, sans changer d'outil, à un prix fixe, en français, par les canaux officiels. »
2. **Ne pas se battre sur la prospection** : Taplio y est installé, et ce terrain est risqué vis-à-vis des règles de LinkedIn. Se distinguer par les idées proposées, la qualité de la relecture et la simplicité.
3. **Mettre en avant la tarification sans crédits**, après avoir vérifié les coûts d'IA réels en Pro et Agence.
4. **Faire valider Instagram par Meta** : c'est le plus gros frein à lever pour que l'argument « LinkedIn + Instagram » soit crédible.
5. **Tester deux concurrents une soirée chacun** (par exemple Taplio et Supergrow, ou RedactAI) et noter ce qu'ils font mieux.

## 5. Sources consultées

- Taplio, tarifs 2026 : https://taplio.com/blog/taplio-pricing
- AuthoredUp, tarifs : https://authoredup.com/pricing
- Metricool, tarifs : https://metricool.com/fr/pricing/
- Taplio contre Supergrow : https://taplio.com/blog/taplio-vs-supergrow
- Taplio contre Buffer : https://taplio.com/blog/taplio-vs-buffer
- Générateurs de posts LinkedIn IA : https://magicpost.in/fr/blog/meilleur-outil-de-publication-linkedin
- Avis RedactAI : https://magicpost.in/fr/blog/redactai-avis-avantages-inconvenients
