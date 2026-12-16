// Questions-réponses de la page /produit/validation-client. Chaque réponse décrit ce que fait le code (lib/approval.js,
// app/api/approve/[token]/[draftId]/route.js, lib/engagementEmails.js) ; ne pas y promettre ce qu'il ne fait pas.
export const FAQ_VALIDATION = [
  ["Mon client doit-il créer un compte pour valider ses posts ?", "Non. Il reçoit un lien privé par e-mail et valide depuis cette page, sans compte ni mot de passe. Le même lien lui donne accès à ses prochains posts."],
  ["Un post part-il avant que le client l'ait validé ?", "Non. Un post au statut « À valider » ne part pas. Il est programmé pour sa date de publication une fois validé par le client. Seule exception : le pilote automatique, désactivé par défaut, qui peut programmer directement sans passer par « À valider »."],
  ["Que se passe-t-il si le client demande une modification ?", "Il écrit ce qui doit changer, le commentaire est obligatoire. Le post reste en attente et la demande apparaît dans votre liste « À traiter ». Vous êtes prévenu par une notification dans l'application et par e-mail."],
  ["Puis-je relancer automatiquement un client qui ne répond pas ?", "Oui, client par client. Si vous activez les relances, Vercéa renvoie un e-mail tous les 3 jours tant que des posts attendent, jusqu'à 3 relances par série. Le réglage est désactivé par défaut."],
  ["Comment retirer l'accès d'un client à son lien ?", "Vous générez un nouveau lien depuis l'espace du client : l'ancien lien cesse de fonctionner."],
  ["Le client voit-il les posts des autres clients ?", "Non. Chaque client a son propre lien et son propre espace : il ne voit que ses posts."],
  ["Quelle offre inclut la validation client ?", "L'offre Agence. Elle comprend un espace par client, la validation par lien privé et un rapport mensuel par client."],
];
