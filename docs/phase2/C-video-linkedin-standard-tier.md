# Vidéo de démonstration demandée par LinkedIn (passage au « Standard Tier »)

*Préparé le 29 décembre 2026. Je n'ai pas accès à votre compte LinkedIn ni à l'application en production : je n'ai jamais vu l'écran tourner. Ce document est un plan et un texte à dire. **Vous** enregistrez la vidéo, sur votre vrai compte, et vous vérifiez que chaque écran montré correspond à ce que fait réellement l'application.*

## Ce que LinkedIn demande (message de Neha, LinkedIn API Management Team)
1. Une vidéo téléchargeable (lien Google Drive ou pièce jointe) : LinkedIn la garde pour audit.
2. Un commentaire audio en **anglais américain** qui explique ce qu'on voit.
3. L'**écran de consentement OAuth** (les permissions demandées au membre).
4. **Gestion de page** : quelles informations sur les membres qui ont réagi ou commenté sont montrées à l'administrateur de la page dans l'application.
5. Publier un post depuis l'application, puis le montrer sur la page LinkedIn avec ses commentaires ou réactions.
6. **Gestion de profil** : ce que voit l'utilisateur quand il lit le commentaire d'un membre (champs du profil du commentateur).
7. **Statistiques de page** : comment on suit la performance des posts.

## Règle d'or : montrer ce qui existe vraiment
LinkedIn archive la vidéo. Ne montrez rien que l'application ne fait pas, et ne cachez rien. Ce que le code fait aujourd'hui (vérifié dans le dépôt) :
- **Connexion de la page** (`app/api/linkedin/auth-org`) : permissions demandées `w_organization_social`, `rw_organization_admin`, `r_organization_social_feed`, `w_organization_social_feed`, et `r_organization_followers` (recherche de personnes à mentionner).
- **Commentaires d'un post de page** (`app/api/linkedin/comments`) : l'application affiche le texte, la date, le nombre de « j'aime » et le nom de l'auteur **quand LinkedIn le renvoie** ; sinon elle écrit « Membre LinkedIn ». Elle peut répondre à un commentaire.
- **Leads** (`lib/leads.js`) : nom et titre du commentateur **seulement si la recherche de profil est autorisée**, sinon le texte seul ; conservation 24 h (profil, note) et 48 h (commentaire).
- **Profil personnel** : l'application ne lit **pas** les commentaires ni les commentateurs d'un profil personnel (accès LinkedIn non accordé). Dites-le tel quel dans la vidéo pour le point 6 : ne montrez que le cas de la page.
- **Statistiques** : lecture des statistiques de la page et de ses posts (`app/api/linkedin/stats`).

## Plan de la vidéo (cible : 6 à 8 minutes)
1. **Présentation (30 s)** : Vercéa, Wharf SARL, https://vercea.app, outil pour écrire, programmer et mesurer des posts LinkedIn. Application LinkedIn : identifiant client `786qkg73bkqdvj`.
2. **Consentement OAuth (1 min)** : depuis « Connexions », cliquez pour connecter la page. Laissez l'écran de LinkedIn ouvert assez longtemps pour qu'on lise la liste des permissions, puis autorisez. Montrez que la page apparaît connectée.
3. **Publication (1 min 30)** : rédigez un post, relisez-le, publiez-le sur la page. Ouvrez ensuite la page LinkedIn dans un autre onglet et montrez le post publié.
4. **Interactions (2 min)** : sur ce post, ayez un commentaire réel (d'un second compte à vous, par exemple). Montrez dans Vercéa ce qui s'affiche pour l'administrateur : texte, auteur, date, « j'aime ». Dites précisément quels champs du membre apparaissent (voir « Ce que le code fait »). Montrez la réponse envoyée depuis l'application et son rendu sur LinkedIn.
5. **Leads (1 min, si activés)** : montrez ce que voit l'administrateur (auteur, titre s'il existe, note), et dites la durée de conservation et l'absence d'IA et de transfert à un tiers.
6. **Profil personnel (30 s)** : dites que l'application ne lit pas les commentateurs d'un profil personnel.
7. **Statistiques de page (1 min 30)** : montrez l'écran Résultats de la page : impressions, clics, réactions, commentaires, évolution dans le temps.
8. **Données et retrait (30 s)** : montrez la suppression du compte (`app/api/linkedin/delete-data`) et le retrait de l'application.

## Texte à dire (anglais américain, à adapter à ce que vous voyez)
> Hello, this is Jacques Castel from Wharf SARL. This is a walkthrough of Vercéa, at vercea.app, a tool that helps professionals write, schedule and measure LinkedIn posts. Our LinkedIn application's Client ID is 786qkg73bkqdvj, and we are requesting the Standard Tier of the Community Management API.
>
> First, the consent screen. A page administrator clicks "Connect the company page". LinkedIn asks for permission on behalf of the member: you can see the scopes listed here — publishing on the page, reading and writing page social content, reading page administration, and reading page followers to mention people. The member accepts, and the page is now connected.
>
> Now publishing. I write a post, I review it, and I publish it to the company page. Here it is on the LinkedIn page itself.
>
> Now interactions. Here is a comment received on that post. The page administrator sees the comment text, the date, the number of likes, and the commenter's name when LinkedIn returns it. When it does not, the application shows "LinkedIn member". The administrator can reply from here, and here is the reply on LinkedIn.
>
> *(If leads are shown)* The application can also keep the commenter's name, headline and a ranking for the administrator's private follow-up. The ranking uses fixed rules in our own code. No data is sent to an AI model or to any third party. Profile data is deleted after 24 hours and the comment after 48 hours.
>
> For a member's personal profile, the application does not read comments or commenters. It only reads aggregate statistics.
>
> Finally, page analytics. This screen shows the performance of each post: impressions, clicks, reactions and comments, over time.
>
> The user can delete their account and data at any time, and removing the application from LinkedIn disconnects it. Thank you.

## Avant d'enregistrer
- Utilisez **votre propre page** et des commentaires de **vos propres comptes** : ne montrez aucune donnée d'un tiers réel.
- Fermez les onglets avec des informations privées ; ne montrez ni clé secrète, ni jeton, ni le fichier `.env`.
- Si un écran ne se comporte pas comme décrit ici (par exemple le nom du commentateur ne s'affiche pas), **dites-le dans la vidéo** plutôt que de le contourner.
- Vérifiez que la fonction qui montre les « informations du commentateur » est bien à jour sur le serveur (`git pull` et `./deploy.sh`).
- Mettez la vidéo sur Google Drive en accès « toute personne disposant du lien », ou joignez-la au courriel de réponse.

## Réponse à Neha (à envoyer avec la vidéo)
> Hello Neha, thank you. Please find the requested walkthrough video (US English narration) here: [lien]. It shows the OAuth consent screen, publishing to a company page, the member information displayed to the page administrator for comments, the page analytics, and the limits of what we read (no commenter data for personal profiles). Application Client ID: 786qkg73bkqdvj. Please tell us if anything else is needed.
