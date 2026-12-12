import { prisma } from "./db";
import { publishNetworkPost } from "./networkPublish";
import { cleanSlides } from "./postExtras";

export const INSTAGRAM_TARGET = "instagram";

// Publie un post « Instagram seulement » : pas de LinkedIn. La version Instagram est celle déjà relue (NetworkPost) ;
// à défaut, le texte du brouillon, déjà écrit pour Instagram à la génération, part tel quel. Met à jour le statut du brouillon et renvoie { ok, error? }.
export async function publishInstagramOnlyDraft(draft) {
  try {
    const format = draft.type === "story" || draft.type === "reel" ? draft.type : "post";
    if (format === "reel" && !draft.videoUrl) throw new Error("Un réel Instagram exige une vidéo.");
    if (format === "story" && !draft.imageUrl && !draft.videoUrl) throw new Error("Une story Instagram exige une image ou une vidéo.");
    const nSlides = format === "post" ? cleanSlides(draft.documentSlides).length : 0;
    if (nSlides === 1) throw new Error("Un carrousel Instagram compte au moins 2 images.");
    if (format === "post" && !draft.imageUrl && !nSlides) throw new Error("Instagram exige une image : ajoutez-en une au post.");
    let np = await prisma.networkPost.findFirst({ where: { draftId: draft.id, network: "instagram" } });
    if (np?.status === "publié") {
      await prisma.draft.update({ where: { id: draft.id }, data: { status: "publié", publishedAt: np.publishedAt ?? new Date(), publishError: null } });
      return { ok: true };
    }
    if (!np) {
      const text = String(draft.text ?? "").trim().slice(0, 2200);
      if (!text && format !== "story") throw new Error("Le texte est vide.");
      np = await prisma.networkPost.upsert({
        where: { draftId_network: { draftId: draft.id, network: "instagram" } },
        create: { draftId: draft.id, userId: draft.userId, network: "instagram", text: text || "Story", status: "programmé" },
        update: { text: text || "Story" },
      });
    }
    const r = await publishNetworkPost(np, draft);
    if (!r.ok) throw new Error(r.error);
    await prisma.draft.update({ where: { id: draft.id }, data: { status: "publié", publishedAt: new Date(), publishError: null, igStatus: "published" } });
    return { ok: true };
  } catch (e) {
    await prisma.draft.update({ where: { id: draft.id }, data: { status: "erreur", publishError: String(e.message).slice(0, 300), igStatus: "error" } }).catch(() => {});
    return { ok: false, error: e.message };
  }
}
