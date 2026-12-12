import { prisma } from "./db";
import { publishToInstagram } from "./publish-instagram";
import { publishToFacebook } from "./publish-facebook";
import { cleanSlides } from "./postExtras";

// Images du carrousel d'un brouillon (à partir de 2, le post part sur Instagram en carrousel ; Instagram en accepte 10 au plus)
const igSlides = (draft) => (draft.type === "story" || draft.type === "reel" ? [] : cleanSlides(draft.documentSlides).slice(0, 10));

// Publie la version d'un post sur son réseau. Met à jour NetworkPost (publié ou erreur) et renvoie { ok, error? }. Ne lève jamais.
export async function publishNetworkPost(np, draft) {
  try {
    let externalId;
    if (np.network === "instagram") externalId = (await publishToInstagram(np.userId, { text: np.text, imageUrl: draft.imageUrl, ...(draft.type === "story" || draft.type === "reel" ? { format: draft.type, videoUrl: draft.videoUrl ?? null } : igSlides(draft).length >= 2 ? { format: "carousel", slides: igSlides(draft) } : {}) })).igPostId;
    else if (np.network === "facebook") externalId = (await publishToFacebook(np.userId, { text: np.text, imageUrl: draft.imageUrl })).postId;
    else throw new Error("Réseau inconnu.");
    await prisma.networkPost.update({ where: { id: np.id }, data: { status: "publié", externalId: String(externalId ?? ""), error: null, publishedAt: new Date() } });
    return { ok: true };
  } catch (e) {
    await prisma.networkPost.update({ where: { id: np.id }, data: { status: "erreur", error: String(e.message).slice(0, 300) } }).catch(() => {});
    return { ok: false, error: e.message };
  }
}

// Quand le post LinkedIn est publié : part ensuite sur les autres réseaux choisis (une erreur sur l'un n'arrête ni l'autre ni LinkedIn).
export async function publishNetworkPostsForDraft(draftId) {
  try {
    const draft = await prisma.draft.findUnique({ where: { id: draftId }, select: { id: true, imageUrl: true, type: true, videoUrl: true, documentSlides: true } });
    if (!draft) return;
    const list = await prisma.networkPost.findMany({ where: { draftId, status: { in: ["programmé", "erreur"] } } });
    for (const np of list) await publishNetworkPost(np, draft);
  } catch (e) {
    console.error("[réseaux] publication :", e.message);
  }
}
