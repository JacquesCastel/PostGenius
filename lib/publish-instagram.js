import { prisma } from "./db";
import { decryptToken } from "./crypto";

const GRAPH = "https://graph.instagram.com";
export const CAROUSEL_MIN = 2;
export const CAROUSEL_MAX = 10; // limite d'Instagram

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
export async function publishToInstagram(userId, { text, imageUrl, videoUrl = null, format = "post", slides = [] }) {
  const isCarousel = format === "carousel";
  const isStory = format === "story";
  const isReel = format === "reel";
  const caption = isStory ? String(text ?? "").slice(0, 2200) : sanitizeCaption(text); // une story n'a pas de légende publiée

  if (isCarousel && (slides.length < CAROUSEL_MIN || slides.length > CAROUSEL_MAX)) throw new Error(`Un carrousel Instagram compte de ${CAROUSEL_MIN} à ${CAROUSEL_MAX} images.`);
  if (isReel && !videoUrl) throw new Error("Un réel Instagram exige une vidéo.");
  if (isStory && !videoUrl && !imageUrl) throw new Error("Une story Instagram exige une image ou une vidéo.");
  if (!isReel && !isStory && !isCarousel && !imageUrl) {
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

  let publicSlides = [];
  if (isCarousel) {
    if (!appUrl.startsWith("https://")) throw new Error("La publication Instagram n'est disponible qu'en production (les images doivent être accessibles publiquement).");
    publicSlides = slides.map((u) => (String(u).startsWith("/") ? appUrl + u : u));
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

  let creationId;
  if (isCarousel) {
    // Carrousel : un conteneur par image, puis un conteneur parent qui les rassemble (dans l'ordre) avec la légende
    const children = [];
    for (const url of publicSlides) {
      const r = await fetch(`${GRAPH}/${igUserId}/media`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image_url: url, is_carousel_item: true, access_token: token }) });
      if (!r.ok) {
        const err = await r.json().catch(() => ({}));
        throw new Error(`Instagram a refusé une image du carrousel (${err?.error?.message || r.status}).`);
      }
      children.push((await r.json()).id);
    }
    const parent = await fetch(`${GRAPH}/${igUserId}/media`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ media_type: "CAROUSEL", children: children.join(","), caption, access_token: token }) });
    if (!parent.ok) {
      const err = await parent.json().catch(() => ({}));
      throw new Error(`Instagram a refusé la création du carrousel (${err?.error?.message || parent.status}).`);
    }
    creationId = (await parent.json()).id;
  } else {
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
  creationId = (await containerRes.json()).id;
  }

  // Une vidéo est traitée par Instagram avant de pouvoir être publiée : on attend l'état FINISHED (au plus ~4 minutes)
  if (publicVideoUrl || isCarousel) {
    let status = "IN_PROGRESS";
    for (let i = 0; i < 48 && status === "IN_PROGRESS"; i++) {
      await new Promise((r) => setTimeout(r, 5000));
      const st = await fetch(`${GRAPH}/${creationId}?fields=status_code,status&access_token=${encodeURIComponent(token)}`).then((r) => r.json()).catch(() => ({}));
      status = st.status_code || "IN_PROGRESS";
      if (status === "ERROR" || status === "EXPIRED") throw new Error(`Instagram n'a pas pu traiter ${isCarousel ? "les images" : "la vidéo"} (${st.status || status}). Vérifiez le format : MP4, vertical 9:16, 3 à 90 secondes pour un réel.`);
    }
    if (status !== "FINISHED") throw new Error(`Instagram met trop de temps à traiter ${isCarousel ? "les images" : "la vidéo"} : réessayez dans quelques minutes.`);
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
