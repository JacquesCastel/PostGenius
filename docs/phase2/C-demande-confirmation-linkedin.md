# Demande de confirmation écrite à LinkedIn (brouillon à envoyer par vous)

**À qui** : support du programme développeur LinkedIn, via le formulaire d'assistance développeurs https://www.linkedin.com/help/linkedin/ask/dsapi (Form Type : Developer Support ; Application Client ID : l'identifiant de l'application) ou le formulaire d'assistance des API Marketing / Community Management. À envoyer **depuis le compte propriétaire de l'application**. Les champs entre crochets sont à compléter par vous.
**Pourquoi** : les trois fonctions désactivées (`lead_scoring`, `comment_reply_ai`, `auto_engagement`) ne peuvent être réactivées que sur une réponse écrite. Archivez la réponse dans `docs/phase2/validations/` et ajoutez l'entrée dans `lib/complianceRegistry.js` (procédure : `C-rapport-conformite-integrations.md`, §5).
**À vérifier avant l'envoi** : la liste des produits réellement approuvés sur votre application (portail développeur → onglet « Produits »), puis corriger la section 2 si elle diffère.

---

## Message (anglais)

**Subject:** Request for written confirmation — permitted use of LinkedIn APIs and member data in a social-media management tool (App ID [CLIENT_ID])

Hello,

I am writing on behalf of Wharf SARL, publisher of Vercéa (https://vercea.app), a tool that helps professionals and agencies write, schedule and measure LinkedIn posts. Our LinkedIn application is **[APP NAME] (Client ID [CLIENT_ID])**. Before we offer certain features commercially, we would like written confirmation of what our current API access allows. Three features are currently **switched off by default** in production until we hear from you.

**1. Our current use of the APIs (all user-initiated, with each user's own authorisation)**
- Sign in and publish as a member (`openid profile w_member_social`): text, image, document and video posts, scheduled by the user.
- Company pages the user administers (`rw_organization_admin`, `w_organization_social`, `r_organization_social_feed`, `w_organization_social_feed`): publishing, page statistics (`organizationPageStatistics`, `organizationalEntityShareStatistics`) and reading comments received on the page's own posts.
- Member post analytics (`r_member_postAnalytics`) in a separate consent flow.
- Follower search to tag people in a post (`r_organization_followers`), which we can disable.
- AI: we send the **user's own text, notes and sources** to third-party model providers (Anthropic, OpenAI) to draft posts. LinkedIn member data is involved only in the features below.

**2. Questions on our current access** — *[complete from the Products tab]*
a. Which products are approved on this application (Share on LinkedIn, Sign In with LinkedIn using OpenID Connect, Community Management API, Member Post Analytics, other)?
b. Is our use of `r_organization_followers` (search of page followers to mention them) covered by the approved product?
c. Is our use of `r_member_postAnalytics` covered?

**3. The three features we have switched off — please tell us whether each is permitted**

*3.1 Comment-reply suggestions.* For a comment received on the user's own post or page post, we send the **comment text only** (not the author's name or profile) to an AI model (Anthropic) to propose three draft replies. Nothing is sent to LinkedIn automatically: the user reads, edits and publishes the reply with one click.
→ Is sending the text of comments received on a customer's own posts to a third-party AI provider, for this purpose, permitted under the API Terms and the Developer AI Policy? If so, under which conditions (disclosure, provider terms, retention)?

*3.2 Prospect scoring.* For comments received on a company page, we store the commenter's URN and, when the API returns it, name and headline; we keep the profile **24 hours** and the comment **48 hours**, then delete them automatically. A user can ask an AI model (Anthropic) to rate the commenter as a possible lead using headline, company and comment text (name not sent for the rating; first name only for an optional draft message the user sends manually). Nothing is sent to the person automatically.
→ Is this use of commenter data permitted, in particular under *Restricted Uses of LinkedIn Marketing APIs and Data* (lead/prospect use, AI processing by a third party)? If not, which parts (storage, AI scoring, profile lookup) are the problem? Is the profile lookup (`/v2/people/(id:…)`) available to our application at all?

*3.3 Reactions and comments on other people's posts.* The user can post a comment or reaction, with the member's token, on any LinkedIn post URL they paste. Every action is triggered by the user's click, with hourly caps (15 comments and 40 reactions per user per hour). There is no scheduler, no bulk or unattended engagement.
→ Is a user-triggered comment or reaction on third-party posts, from our application, permitted? Would it be treated as automated activity?

**4. One more point**
We publish a user-provided "first comment" under the user's own post right after publication. Please confirm that this is acceptable.

**5. What we will do with your answer**
We will enable only what you confirm and keep the rest off. If a feature requires a specific product or review, please tell us which, and the process and delay.

Thank you. Please reply in writing to [CONTACT EMAIL], quoting the Client ID above.

[Name, role], Wharf SARL

---

## Version française (pour vous)
Objet : demande de confirmation écrite de l'usage des API et des données de membres LinkedIn par un outil de gestion de contenus. Même plan : (1) usages actuels, tous déclenchés par l'utilisateur ; (2) produits API approuvés et couverture de `r_organization_followers` et `r_member_postAnalytics` ; (3) trois fonctions désactivées — suggestion de réponses à des commentaires reçus (texte seul envoyé à une IA tierce), notation de prospects (profil conservé 24 h, commentaire 48 h, IA tierce, message envoyé à la main), commentaires et réactions sur des posts de tiers (au clic, plafonds horaires) ; (4) premier commentaire sous son propre post ; (5) nous n'activerons que ce que vous confirmez.

## Avant d'envoyer
- Les durées (24 h, 48 h) et les plafonds (15, 40 par heure) sont ceux du code actuel (`lib/leadsText.js`, `app/api/linkedin/engage/route.js`).
- Ne joignez aucune donnée de client réel. Ne collez jamais de jeton ni de secret dans le message.
- Gardez le numéro de dossier que LinkedIn vous donnera, il servira de référence dans le registre de validation.
- Une réponse orale, ou un renvoi vers la documentation publique, ne suffit pas pour réactiver : il faut un écrit qui vise chaque fonction.
