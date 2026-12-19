import { requestedFields } from "./reviewRequested";
import { recordPostCreated } from "./auditPost";
import { prisma } from "./db";
import { checkAccess, checkPostQuota } from "./gating";
import { userOwnsTarget } from "./targetOwnership";
import { videoPathFromUrl } from "./video";
import { cleanDirectItem, planDirectItem, LINKEDIN_MAX, MAX_ITEMS } from "./directPostsPlan";

// Crée les posts. Renvoie { created: [{ id, target, status, scheduledAt }], error? } ; s'arrête à la première erreur (quota, canal non connecté).
export async function createDirectPosts(userId, rawItems, { actorId } = {}) {
  const items = Array.isArray(rawItems) ? rawItems : [];
  if (!items.length) return { created: [], error: "Rien à programmer." };
  if (items.length > MAX_ITEMS) return { created: [], error: `Pas plus de ${MAX_ITEMS} posts à la fois.` };
  const cleaned = [];
  for (let i = 0; i < items.length; i++) {
    const r = cleanDirectItem(items[i]);
    if (r.error) return { created: [], error: items.length > 1 ? `Ligne ${i + 1} : ${r.error}` : r.error };
    cleaned.push(r.item);
  }
  const access = await checkAccess(userId);
  if (!access.ok) return { created: [], error: access.error, code: access.code, status: 403 };
  // Canaux : chaque page doit être connectée au compte, Instagram doit l'être aussi
  const wanted = new Set(cleaned.flatMap((it) => it.channels.map((c) => c.target ?? c.network)));
  for (const t of wanted) {
    if (t === "instagram") {
      if (!(await prisma.instagramAccount.findUnique({ where: { userId }, select: { id: true } }).catch(() => null))) return { created: [], error: "Connectez d'abord votre compte Instagram." };
    } else if (!(await userOwnsTarget(userId, t))) return { created: [], error: "Cette page n'est pas connectée à votre compte." };
  }
  // Vidéos importées : elles doivent appartenir au compte
  for (const it of cleaned) {
    for (const c of it.channels) {
      for (const v of [c.extras?.videoUrl, c.videoUrl]) {
        if (v) { try { videoPathFromUrl(v, userId); } catch { return { created: [], error: "Vidéo invalide." }; } }
      }
    }
  }
  const created = [];
  for (const item of cleaned) {
    for (const d of planDirectItem(item)) {
      const quota = await checkPostQuota(userId);
      if (!quota.ok) return { created, error: quota.error, code: quota.code, status: 403 };
      const draft = await prisma.draft.create({
        data: { userId, type: d.type ?? "simple", theme: "", expertise: "", tone: "", maxChars: LINKEDIN_MAX, text: d.text, generatedText: d.extras?.generatedText ?? d.text, ...(d.extras ? { theme: d.extras.theme, mood: d.extras.mood, mentions: d.extras.mentions, poll: d.extras.poll, documentSlides: d.extras.documentSlides, videoUrl: d.extras.videoUrl, youtubeUrl: d.extras.youtubeUrl, firstComment: d.extras.firstComment } : {}), imageUrl: d.imageUrl, ...(d.type && d.videoUrl ? { videoUrl: d.videoUrl } : {}), ...(d.slides?.length ? { documentSlides: JSON.stringify(d.slides) } : {}), target: d.target, status: d.status, ...requestedFields(d.status), scheduledAt: d.scheduledAt },
        select: { id: true, target: true, status: true, scheduledAt: true },
      });
      for (const n of d.networks) {
        await prisma.networkPost.create({ data: { draftId: draft.id, userId, network: n.network, text: n.text, status: "programmé" } });
      }
      void recordPostCreated(userId, draft, { origine: "publication directe", actorId });
      created.push(draft);
    }
  }
  return { created };
}
