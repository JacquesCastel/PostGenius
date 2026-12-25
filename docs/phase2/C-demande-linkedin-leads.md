# Demande de confirmation écrite à LinkedIn — leads (notation sans IA)

**À qui** : support du programme développeur LinkedIn, via le formulaire d'assistance LinkedIn pour les développeurs : https://www.linkedin.com/help/linkedin/ask/dsapi (le portail développeur n'a pas de bouton « Contact us » dans l'application : on ouvre ce lien directement, **connecté avec le compte propriétaire de l'application**). Champs : **Application Client ID** = l'identifiant de l'application des pages ; **Form Type** = **Developer Support** (« Vetting Appeal » ne sert que pour un refus d'accès) ; **What API Product do you require support for?** = Community Management ; **Description** = le message ci-dessous (objet et corps). Aucun type de formulaire ne vise une question « usage permis » : Developer Support est le plus proche.
**À compléter par vous** : les champs entre crochets ([APP NAME], [CONTACT EMAIL], [Nom, fonction]) ; l'identifiant client (786qkg73bkqdvj, application des pages) est déjà inscrit ; il reste la liste des produits approuvés (portail → onglet « Produits »).
**Pourquoi** : la fonction `lead_scoring` a été activée le 25 décembre 2026 par décision du gérant, **sans** confirmation écrite de LinkedIn (voir `docs/phase2/validations/leads-sans-ia.md`). Cette demande régularise la situation : le message ci-dessous le dit à LinkedIn sans détour et s'engage à couper la fonction si la réponse est négative. Archivez la réponse et son numéro de dossier dans `docs/phase2/validations/leads-sans-ia.md`. Cette demande ne porte que sur les leads : les réponses IA aux commentaires restent désactivées et ne sont pas demandées.

---

## Message (anglais)

**Subject:** Request for written confirmation — storing and ranking commenters of a company page, without AI (App ID 786qkg73bkqdvj)

Hello,

I am writing on behalf of Wharf SARL, publisher of Vercéa (https://vercea.app), a tool that helps professionals and agencies write, schedule and measure LinkedIn posts. Our LinkedIn application is **[APP NAME] (Client ID 786qkg73bkqdvj)**. We would like written confirmation for one feature. **For transparency: this feature was switched on in production on 25 December 2026, before we had your written confirmation.** If your answer is that it is not permitted, or if you ask us to stop while you review, we will switch it off immediately and delete the stored data.

**1. The feature**
A user connects a company page they administer. For comments received on that page's own posts, the application:
- reads the notifications of the page (Organization Social Action Notifications API, `organizationalEntityNotifications`, at most every 30 minutes) and the text of each new comment (`socialActions/{post}/comments`);
- stores the commenter's member URN, the comment text and the post address, and, only when the API returns them, the commenter's name and headline;
- ranks each commenter (excellent / good / average / low) with **fixed rules in our own code** that compare the headline, company and comment to the criteria the user wrote (for example "marketing directors of SMEs"). **No commenter data is sent to any AI model or to any third party.**
- offers a first message built from a **fixed template**, which the user reads, edits and sends manually. The application never sends anything to the person.

**2. Retention and use**
- Commenter profile (name, headline) and the ranking: deleted automatically after **24 hours**. Comment and the whole record: deleted after **48 hours**.
- No export, no sale, no sharing with other customers, no combination with other data sources, no advertising use.

**3. Our questions**
a. Which products are approved on this application? *[list from the Products tab]*
b. Is reading comments received on a company page's own posts, and storing their author and text for 24 / 48 hours, permitted under our approved products and the API Terms?
c. Is ranking commenters with our own rules, for the page administrator's private follow-up, permitted (in particular under *Restricted Uses of LinkedIn Marketing APIs and Data*)? If not, which part is the problem (storage, ranking, template message)?
d. Is the profile lookup (`/v2/people/(id:…)`) available to our application? If not, we will rely on the comment text only.
e. Separate question, for a later step: for comments received on a **member's own posts** (personal profile, not a company page), is there an API product that would let the member's application read the commenters' identity (name, headline), with the member's consent? Today we only read aggregate statistics (`memberCreatorPostAnalytics`, scope `r_member_postAnalytics`) and cannot see who commented. We will not build anything on this point without your written answer.

**4. What we will do with your answer**
We will keep enabled only what you confirm and switch off the rest. If a specific product or review is required, please tell us which, and the process and delay.

Thank you. Please reply in writing to [CONTACT EMAIL], quoting the Client ID above.

[Nom, fonction], Wharf SARL

---

## Version française (pour vous)
Objet : confirmation écrite avant d'activer les leads. Le message explique que Vercéa enregistre les auteurs de commentaires reçus sur votre page entreprise, les note par des règles fixes **sans IA ni transfert à un tiers**, propose un message à partir d'un modèle que vous envoyez vous-même, et efface le profil et la note après 24 h, le commentaire après 48 h. Il demande : (a) quels produits sont approuvés ; (b) si lire et garder ces commentaires est permis ; (c) si la notation par règles est permise, sinon quelle partie pose problème ; (d) si la recherche de profil est disponible ; (e) s'il existe un accès qui permette de lire les commentateurs d'un profil personnel (aujourd'hui impossible) ; et il précise que la fonction a déjà été activée avant leur réponse et sera coupée si la réponse est négative.

## Avant d'envoyer
- Ne joignez aucune donnée de client réel, ni jeton, ni secret.
- Gardez le numéro de dossier que LinkedIn vous donne : il servira de référence dans le registre.
- Une réponse orale ou un renvoi vers la documentation publique ne suffit pas : il faut un écrit qui vise cette fonction.
