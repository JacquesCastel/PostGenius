import { recordPostCreated } from "@/lib/auditPost";
import { sessionActorId } from "@/lib/audit";
import { cleanImageRef } from "@/lib/imageRef";
import { NextResponse } from "next/server";
import { normalizeMood } from "@/lib/moods";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { videoPathFromUrl } from "@/lib/video";
import { parseYouTubeId, youtubeWatchUrl } from "@/lib/youtube";
import { checkPostQuota, checkAccess, limitBody } from "@/lib/gating";
import { renderPostTemplate } from "@/lib/templates";
import { saveImage } from "@/lib/image";
import { isOrgUrn } from "@/lib/publishVoice";
import { findKit } from "@/lib/brandKitStore";
import { sanitizeMentions, parseMentions } from "@/lib/mentions";
import { cleanPoll, cleanSlides } from "@/lib/postExtras";
import { resolveDraftAssociations, linkRecoToDraft } from "@/lib/editorial/recoTrace";
import { userOwnsTarget } from "@/lib/targetOwnership";

const DEFAULT_KIT = {
  primaryColor:   "#0a66c2",
  secondaryColor: "#ffffff",
  accentColor:    "#ff5a5f",
  logoUrl:        null,
  fontFamily:     "Inter",
  bgStyle:        "solid",
  tagline:        null,
};

/**
 * Génère un visuel de gabarit et l'attache au draft — en arrière-plan (fire & forget).
 * Appelé uniquement si l'utilisateur a une BrandKit configurée.
 */
async function attachTemplateImage(draftId, userId, text, contextId = null) {
  try {
    const kitRow = await findKit(userId, contextId);
    if (!kitRow) return; // Pas de charte → pas de génération auto

    const kit = { ...DEFAULT_KIT, ...kitRow };
    if (kit.logoUrl?.startsWith("/")) {
      const base = process.env.APP_URL ?? "http://localhost:3000";
      kit.logoUrl = `${base}${kit.logoUrl}`;
    }

    const png = await renderPostTemplate({ text, brandKit: kit });
    const { url } = await saveImage(png.toString("base64"));

    await prisma.draft.update({
      where: { id: draftId },
      data: { imageUrl: url },
    });
  } catch {
    // Non bloquant — on ne remonte pas l'erreur
  }
}

// Brouillons de l'utilisateur connecté

export async function GET(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });

  const drafts = await prisma.draft.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    omit: { generatedText: true }, // usage interne : inutile côté client, doublerait le poids de la liste
    include: { campaign: { select: { name: true } }, networkPosts: { select: { network: true, status: true } } }, // affiché sur les cartes de « Mes posts » et sert de filtre
  });
  return NextResponse.json({
    drafts: drafts.map((d) => ({ ...d, extra: d.extra ? JSON.parse(d.extra) : null })),
  });
}

export async function POST(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });

  const { type, theme, expertise, tone, maxChars, text, generatedText, extra, inspirationUrl, imageUrl, imagePrompt, videoUrl, youtubeUrl, pillarId, recoId, target, contextId, momentId, mood, mentions, poll, documentSlides, firstComment } =
    await req.json();
  if (!text?.trim()) return NextResponse.json({ error: "Texte requis." }, { status: 400 });
  const imageRef = cleanImageRef(imageUrl);
  if (imageRef === false) return NextResponse.json({ error: "Image invalide : utilisez une image de votre médiathèque." }, { status: 400 });

  if (videoUrl) {
    try {
      videoPathFromUrl(videoUrl, userId);
    } catch {
      return NextResponse.json({ error: "Vidéo invalide." }, { status: 400 });
    }
  }

  if (youtubeUrl && !parseYouTubeId(youtubeUrl)) {
    return NextResponse.json({ error: "Lien YouTube invalide." }, { status: 400 });
  }
  // Compte de publication prévu à la création : profil ("person", défaut) ou page entreprise
  if (target !== undefined && target !== "person" && target !== "instagram" && !isOrgUrn(target)) {
    return NextResponse.json({ error: "Compte de publication invalide." }, { status: 400 });
  }

  if (target !== undefined && !(await userOwnsTarget(userId, target))) {
    return NextResponse.json({ error: target === "instagram" ? "Connectez d'abord votre compte Instagram." : "Cette page n'est pas connectée à votre compte." }, { status: 400 });
  }

  // Entreprise pour laquelle le post est écrit (facultatif ; nul = entreprise principale)
  let draftContextId = null;
  if (contextId) {
    const own = await prisma.context.findFirst({ where: { id: String(contextId), userId }, select: { id: true } });
    if (!own) return NextResponse.json({ error: "Thématique introuvable." }, { status: 400 });
    draftContextId = own.id;
  }

  // Temps fort auquel le post est rattaché (facultatif) : il doit appartenir à la même thématique
  let draftMomentId = null;
  if (momentId) {
    const m = await prisma.moment.findFirst({ where: { id: String(momentId), userId }, select: { id: true, contextId: true } });
    if (!m) return NextResponse.json({ error: "Temps fort introuvable." }, { status: 400 });
    if ((m.contextId ?? null) !== draftContextId) return NextResponse.json({ error: "Ce temps fort appartient à une autre thématique." }, { status: 400 });
    draftMomentId = m.id;
  }

  // Pilier et proposition « Que publier ? » : chacun doit appartenir au compte (jamais l'identifiant d'un autre compte) ; le pilier de la proposition est lu côté serveur
  const assoc = await resolveDraftAssociations(userId, { pillarId, recoId });
  if (assoc.error) return NextResponse.json({ error: assoc.error }, { status: 400 });

  const access = await checkAccess(userId);
  if (!access.ok) return NextResponse.json({ error: access.error, code: access.code }, { status: 403 });

  const quota = await checkPostQuota(userId);
  if (!quota.ok) return NextResponse.json(limitBody(quota), { status: 403 });

  const draft = await prisma.draft.create({
    data: {
      userId,
      type: type ?? "simple",
      theme: theme ?? "",
      expertise: expertise ?? "",
      tone: tone ?? "",
      maxChars: maxChars ?? 3000,
      text,
      // Texte d'origine de l'IA (avant modifications) : sert à repérer les habitudes d'édition.
      generatedText: typeof generatedText === "string" && generatedText.trim() ? generatedText : text,
      extra: extra ? JSON.stringify(extra) : null,
      inspirationUrl: inspirationUrl || null,
      imageUrl: imageRef || null,
      imagePrompt: imagePrompt || null,
      videoUrl: videoUrl || null,
      youtubeUrl: youtubeUrl ? youtubeWatchUrl(parseYouTubeId(youtubeUrl)) : null,
      pillarId: assoc.pillarId,
      ...(target ? { target } : {}),
      contextId: draftContextId,
      momentId: draftMomentId,
      mood: normalizeMood(mood),
      poll: (() => { const c = cleanPoll(poll); return c ? JSON.stringify(c) : null; })(),
      documentSlides: (() => { const c = cleanSlides(documentSlides); return c.length ? JSON.stringify(c) : null; })(),
      firstComment: typeof firstComment === "string" && firstComment.trim() ? firstComment.trim().slice(0, 1250) : null,
      // Pages et personnes taguées dès la création (voir MentionTool)
      mentions: (() => { const m = sanitizeMentions(typeof mentions === "string" ? parseMentions(mentions) : mentions); return m.length ? JSON.stringify(m) : null; })(),
    },
  });

  void (async () => recordPostCreated(userId, draft, { origine: "manuel", actorId: await sessionActorId(req) }))();

  // Lien proposition → brouillon : jamais bloquant pour la création du post (voir lib/editorial/recoTrace.js)
  if (assoc.recoId) await linkRecoToDraft(userId, assoc.recoId, draft.id).catch((e) => console.error("[reco-trace] lien non écrit :", e?.message));

  // Génération auto du visuel de gabarit (fire & forget — uniquement si imageUrl non fournie et BrandKit existe)
  if (!imageUrl && (type === "simple" || !type)) {
    attachTemplateImage(draft.id, userId, text, draftContextId).catch(() => {});
  }

  const { generatedText: _omit, ...publicDraft } = draft;
  return NextResponse.json({ draft: { ...publicDraft, extra: extra ?? null } });
}
