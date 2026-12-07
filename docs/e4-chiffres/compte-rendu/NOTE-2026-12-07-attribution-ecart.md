# Note explicative datée — test E4 : à quoi l'écart est-il attribué ?

**Statut : PROJET soumis à validation de Jacques. Non publié.**
**Date de la note : 7 décembre 2026.** Elle complète le compte rendu du test E4 (résultats du 10 novembre 2026) sans le modifier : le compte rendu, le protocole, les annexes et les empreintes restent tels qu'ils ont été publiés.

## Pourquoi cette note

Le compte rendu conclut : « Dans notre test, l'écart vient de l'invite de LinkeePost et pas du modèle utilisé » (aujourd'hui Vercéa). Nous avons relu cette phrase contre les tableaux du compte rendu. Elle est étayée, à condition de lire correctement quelle comparaison la soutient, et de ne pas la résumer avec d'autres formulations plus approximatives.

## Ce qui étaye l'attribution

Les conditions C (LinkeePost) et D utilisent toutes deux un modèle d'Anthropic ; D est ce modèle appelé directement, avec les mêmes faits et la même consigne, sans l'invite de LinkeePost (compte rendu, section des limites : « La comparaison C contre D isole l'invite à modèle constant »).

| Comparaison | Première lecture | Seconde lecture (sans chiffres d'exemple et de conseil) |
|---|---|---|
| C (LinkeePost) | 0,3 par post | 0,1 |
| D (même modèle, sans l'invite) | 2,4 par post | 1,9 |

À modèle constant, l'écart subsiste dans les deux façons de compter. C'est cette comparaison, et non C contre B, qui permet d'écrire que l'écart vient de ce qui entoure le modèle plutôt que du modèle.

## Ce qui est plus fragile

1. **« L'invite » désigne en réalité le moteur de génération de LinkeePost dans son ensemble** (profil, invite et enchaînement du moteur historique), non un texte d'invite isolé. L'expérience ne distingue pas ces éléments. Formulation prudente : « ce qui entoure le modèle dans le moteur historique ».
2. **C contre B ne compare pas à modèle constant.** B est un modèle d'OpenAI, C un modèle d'Anthropic. Toute phrase du type « le même modèle seul » appliquée à C contre B est inexacte. Elle apparaît dans la rubrique « Ce qui ne nous avantage pas » de la page du test (« moins d'éléments contrôlables que ceux du même modèle seul (33 contre 64) ») : le terme de comparaison à modèle constant est D, soit 33 contre 57 éléments relevés. Le 64 correspond à B, autre modèle.
3. **Limites déjà publiées, qui restent entières** : dix sujets fictifs, une génération par cas, un seul classeur qui connaissait la condition de LinkeePost, second classeur non réalisé (décision du 10 novembre 2026), consigne qui demande des chiffres.
4. **La seconde façon de compter est une analyse de sensibilité**, pas une correction : elle ne modifie pas le résultat publié, elle montre sa dépendance aux règles de comptage. Dans cette lecture, l'écart entre C et B tombe à 1,5, cas non prévu par les règles écrites à l'avance, publié tel quel.

## Ce que cela ne permet pas de dire

- Que le test mesure l'efficacité du contrôle des chiffres de Vercéa aujourd'hui : il porte sur le moteur historique, dans les conditions de novembre 2026.
- Que Vercéa n'invente jamais, ni qu'il surpasse en général un autre modèle ou un autre outil.

## Proposition de texte à publier (à valider)

> *Note du 7 décembre 2026.* L'écart observé entre Vercéa (alors LinkeePost) et le même modèle d'Anthropic appelé directement (conditions C et D : 0,3 contre 2,4 éléments non supportés par post) subsiste quand on retire les chiffres d'exemple et de conseil (0,1 contre 1,9). C'est cette comparaison, à modèle constant, qui soutient l'attribution de l'écart à ce qui entoure le modèle dans le moteur historique, et non au modèle lui-même. La comparaison avec la condition B porte sur un autre modèle, d'OpenAI, et ne permet pas la même conclusion. Le test ne distingue pas, dans le moteur historique, l'invite de ses autres composantes. Il ne mesure pas le contrôle des chiffres actuel.

## Modifications éventuelles, après validation (aucune n'est faite)

1. Publier la note ci-dessus à côté du compte rendu, datée, avec un lien depuis la page `/preuves/test-e4` (ajout, sans retouche du texte historique).
2. Rectifier la formulation « du même modèle seul (33 contre 64) » de la page du test par une mention datée renvoyant à la note, ou la conserver et laisser la note l'expliciter. La modification d'un texte historique est une décision éditoriale de Jacques.
3. Ne pas utiliser la formule « le même modèle » dans les pages commerciales pour comparer C et B (aucune ne le fait aujourd'hui dans la refonte ; vérifié).

## Vérification des liens publics

Les liens (gel du protocole, complément pour la condition C, empreinte de la clé d'anonymisation, dépôt des annexes) sont listés dans le compte rendu et dans `lib/e4Page.js`. Leur disponibilité en ligne n'a pas pu être contrôlée depuis cet environnement (accès réseau restreint) : à vérifier par Jacques.
