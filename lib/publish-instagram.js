import { prisma } from "./db";
import { decryptToken } from "./crypto";

const GRAPH = "https://graph.instagram.com";

// Caption Instagram : max 2200 caractères.
function sanitizeCaption(text) {
  if (!text) throw new Error("Texte du post vide.");
  return text.length > 2200 ? text.slice(0, 2197) + "…" : text;
}

// Publie un post image sur Instagram Business/Creator via Instagram Login.
// imageUrl doit être une URL PUBLIQUE (https://...).
// En local (localhost), Instagram ne peut pas accéder à l'image — testez en prod.
//
// Renvoie { igPostId } ou lève une Error avec un message lisible.
export async function publishToInstagram(userId, { text, imageUrl, videoUrl = null, format = "post" }) {
  const isStory = format === "story";
  const isReel = format === "reel";
  const caption = isStory ? String(text ?? "").slice(0, 2200) : sanitizeCaption(text); // une story n'a pas de légende publiée

  if (isReel && !videoUrl) throw new Error("Un réel Instagram exige une vidéo.");
  if (isStory && !videoUrl && !imageUrl) throw new Error("Une story Instagram exige une image ou une vidéo.");
  if (!isReel && !isStory && !imageUrl) {
    throw new Error(
      "Instagram nécessite une image pour publier sur le feed. Générez une image avant de publier."
    );
  }

  // Le média doit être accessible publiquement
  const appUrl = process.env.APP_URL || "";
  let publicImageUrl = imageUrl;
  let publicVideoUrl = null;
  if (videoUrl) {
    const m = /^\/api\/videos\/([a-z0-9]{10,40}_[a-f0-9]{16}\.mp4)$/.exec(videoUrl);
    if (!m) throw new Error("Vidéo introuvable.");
    if (!appUrl.startsWith("https://")) throw new Error("La publication Instagram n'est disponible qu'en production (la vidéo doit être accessible publiquement).");
    publicVideoUrl = `${appUrl}/api/media/instagram-video/${m[1]}`;
  }
  if (imageUrl && imageUrl.startsWith("/")) {
    if (!appUrl.startsWith("https://")) {
      throw new Error(
        "La publication Instagram n'est disponible qu'en production (l'image doit être accessible publiquement)."
      );
    }
    publicImageUrl = appUrl + imageUrl;
  }

  const account = await prisma.instagramAccount.findUnique({ where: { userId } });
  if (!account) throw new Error("Compte Instagram non connecté.");

  const token = decryptToken(account.pageToken);
  if (!token) throw new Error("Token Instagram invalide — reconnectez votre compte.");

  // Vérification expiration
  if (account.expiresAt && account.expiresAt < new Date()) {
    throw new Error("Token Instagram expiré — reconnectez votre compte Instagram.");
  }

  // L'identifiant renvoyé à la connexion n'est pas toujours celui du compte professionnel : « me » désigne le compte du jeton, sans ambiguïté
  const igUserId = "me";

  // Étape 1 : créer le conteneur média
  const containerRes = await fetch(`${GRAPH}/${igUserId}/media`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...(isReel ? { media_type: "REELS", video_url: publicVideoUrl, share_to_feed: true } : isStory ? { media_type: "STORIES", ...(publicVideoUrl ? { video_url: publicVideoUrl } : { image_url: publicImageUrl }) } : { image_url: publicImageUrl }),
      ...(isStory ? {} : { caption }),
      access_token: token,
    }),
  });
  if (!containerRes.ok) {
    const err = await containerRes.json().catch(() => ({}));
    const detail = err?.error?.message || containerRes.status;
    throw new Error(`Instagram a refusé la création du post (${detail}).`);
  }
  const { id: creationId } = await containerRes.json();

  // Une vidéo est traitée par Instagram avant de pouvoir être publiée : on attend l'état FINISHED (au plus ~4 minutes)
  if (publicVideoUrl) {
    let status = "IN_PROGRESS";
    for (let i = 0; i < 48 && status === "IN_PROGRESS"; i++) {
      await new Promise((r) => setTimeout(r, 5000));
      const st = await fetch(`${GRAPH}/${creationId}?fields=status_code,status&access_token=${encodeURIComponent(token)}`).then((r) => r.json()).catch(() => ({}));
      status = st.status_code || "IN_PROGRESS";
      if (status === "ERROR" || status === "EXPIRED") throw new Error(`Instagram n'a pas pu traiter la vidéo (${st.status || status}). Vérifiez le format : MP4, vertical 9:16, 3 à 90 secondes pour un réel.`);
    }
    if (status !== "FINISHED") throw new Error("Instagram met trop de temps à traiter la vidéo : réessayez dans quelques minutes.");
  }

  // Étape 2 : publier le conteneur
  const publishRes = await fetch(`${GRAPH}/${igUserId}/media_publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ creation_id: creationId, access_token: token }),
  });
  if (!publishRes.ok) {
    const err = await publishRes.json().catch(() => ({}));
    const detail = err?.error?.message || publishRes.status;
    throw new Error(`Instagram a refusé la publication (${detail}).`);
  }
  const { id: igPostId } = await publishRes.json();
  return { igPostId };
}
