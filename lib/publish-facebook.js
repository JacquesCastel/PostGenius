import { prisma } from "./db";
import { decryptToken } from "./crypto";

const GRAPH = "https://graph.facebook.com/v21.0";

// Publie sur la page Facebook connectée : texte seul (/feed) ou image avec légende (/photos, l'image doit être publique).
// Renvoie { postId } ou lève une Error au message lisible.
export async function publishToFacebook(userId, { text, imageUrl }) {
  if (!text?.trim()) throw new Error("Texte du post vide.");
  const account = await prisma.facebookAccount.findUnique({ where: { userId } });
  if (!account) throw new Error("Page Facebook non connectée.");
  const token = decryptToken(account.pageToken);
  if (!token) throw new Error("Jeton Facebook invalide : reconnectez votre page.");

  let publicImage = null;
  if (imageUrl) {
    const appUrl = process.env.APP_URL || "";
    if (imageUrl.startsWith("/")) {
      if (!appUrl.startsWith("https://")) throw new Error("La publication d'image sur Facebook n'est disponible qu'en production.");
      publicImage = appUrl + imageUrl;
    } else publicImage = imageUrl;
  }

  const res = await fetch(`${GRAPH}/${account.pageId}/${publicImage ? "photos" : "feed"}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(publicImage ? { url: publicImage, caption: text, access_token: token } : { message: text, access_token: token }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const code = err?.error?.code;
    if (code === 190) throw new Error("Facebook a expiré votre connexion : reconnectez votre page.");
    throw new Error(`Facebook a refusé la publication (${err?.error?.message || res.status}).`);
  }
  const d = await res.json();
  return { postId: d.post_id || d.id };
}
