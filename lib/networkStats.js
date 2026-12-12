import { prisma } from "./db";
import { decryptToken } from "./crypto";
import { parseInstagramStats, parseFacebookStats, needsCapture } from "./networkStatsParse.js";

export { insightValue, parseInstagramStats, parseFacebookStats, needsCapture } from "./networkStatsParse.js";

// Mesures des posts publiés sur Instagram et Facebook (lues chez Meta, sans IA). Alimentent les rapports.
// Les formats de réponse de Meta changent : chaque lecture est tolérante (une mesure absente reste vide, jamais inventée).
const IG = "https://graph.instagram.com";
const FB = "https://graph.facebook.com/v21.0";
const getJson = async (url) => {
  const r = await fetch(url);
  const d = await r.json().catch(() => ({}));
  return r.ok ? d : null;
};

async function readInstagram(np, format = "post") {
  const acc = await prisma.instagramAccount.findUnique({ where: { userId: np.userId } });
  const token = acc && decryptToken(acc.pageToken);
  if (!token) return null;
  // Une story n'a ni j'aime ni commentaires ni enregistrements : mesures propres (portée, vues, partages, réponses), la lecture classique serait refusée en bloc
  const media = format === "story" ? null : await getJson(`${IG}/${np.externalId}?${new URLSearchParams({ fields: "like_count,comments_count", access_token: token })}`);
  const sets = format === "story" ? ["reach,views,shares,replies", "reach,shares,replies", "reach"] : ["reach,views,saved,shares", "reach,saved,shares"];
  let ins = null;
  for (const metric of sets) { ins = await getJson(`${IG}/${np.externalId}/insights?${new URLSearchParams({ metric, access_token: token })}`); if (ins) break; }
  return media || ins ? parseInstagramStats(media, ins, format) : null;
}

async function readFacebook(np) {
  const acc = await prisma.facebookAccount.findUnique({ where: { userId: np.userId } });
  const token = acc && decryptToken(acc.pageToken);
  if (!token) return null;
  const post = await getJson(`${FB}/${np.externalId}?${new URLSearchParams({ fields: "reactions.summary(true).limit(0),comments.summary(true).limit(0),shares", access_token: token })}`);
  const ins = (await getJson(`${FB}/${np.externalId}/insights?${new URLSearchParams({ metric: "post_impressions_unique,post_impressions", access_token: token })}`))
    ?? (await getJson(`${FB}/${np.externalId}/insights?${new URLSearchParams({ metric: "post_media_view", access_token: token })}`));
  return post || ins ? parseFacebookStats(post, ins) : null;
}

let lastRun = 0;
// Relève les mesures des posts publiés sur les autres réseaux (au plus toutes les 3 h, 60 posts par passage)
export async function captureNetworkStats({ now = new Date(), force = false } = {}) {
  if (!force && Date.now() - lastRun < 3 * 3600000) return { skipped: true };
  lastRun = Date.now();
  const candidates = await prisma.networkPost.findMany({
    where: { status: "publié", externalId: { not: null }, publishedAt: { gte: new Date(now.getTime() - 45 * 86400000) } },
    orderBy: { statsAt: { sort: "asc", nulls: "first" } },
    take: 300,
    include: { draft: { select: { type: true } } },
  });
  let done = 0;
  for (const np of candidates.filter((c) => needsCapture(c, now)).slice(0, 60)) {
    try {
      const stats = np.network === "instagram" ? await readInstagram(np, np.draft?.type === "story" || np.draft?.type === "reel" ? np.draft.type : "post") : np.network === "facebook" ? await readFacebook(np) : null;
      if (!stats) continue;
      // Une mesure absente de cette lecture ne remplace pas la valeur déjà relevée (sinon elle redeviendrait vide)
      const known = Object.fromEntries(Object.entries(stats).filter(([, v]) => v !== null && v !== undefined));
      await prisma.networkPost.update({ where: { id: np.id }, data: { ...known, statsAt: now } });
      done++;
    } catch (e) {
      console.error(`[réseaux] mesures ${np.network} ${np.id} :`, e.message);
    }
  }
  return { captured: done };
}
