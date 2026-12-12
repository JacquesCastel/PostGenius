import { prisma } from "./db";

// « Supprimer mes données Instagram » : déconnecte Instagram et efface ce que Vercéa en a conservé pour ce compte
// (jeton chiffré, identifiant et nom du compte, photo de profil, identifiants des publications chez Instagram, mesures relevées).
// Les textes des posts restent : ce sont les contenus de l'utilisateur, pas des données reçues d'Instagram.
export async function deleteInstagramData(userId) {
  const [account, measures] = await prisma.$transaction([
    prisma.instagramAccount.deleteMany({ where: { userId } }),
    prisma.networkPost.updateMany({
      where: { userId, network: "instagram" },
      data: { externalId: null, reach: null, impressions: null, likes: null, comments: null, shares: null, saves: null, statsAt: null },
    }),
  ]);
  return { connections: account.count, posts: measures.count };
}
