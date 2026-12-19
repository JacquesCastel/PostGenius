import { requestedFields } from "@/lib/reviewRequested";
import { cleanImageRef } from "@/lib/imageRef";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { videoPathFromUrl } from "@/lib/video";
import { parseYouTubeId, youtubeWatchUrl } from "@/lib/youtube";
import { parisDay } from "@/lib/campaignPlan";
import { sanitizeMentions } from "@/lib/mentions";
import { cleanPoll, cleanSlides } from "@/lib/postExtras";
import { recordRecoDraftDeletion } from "@/lib/editorial/recoTrace";
import { userOwnsTarget } from "@/lib/targetOwnership";
import { publishNetworkPostsForDraft } from "@/lib/networkPublish";
import { reviewRuleFor, resetFieldsDb, REVIEW_REQUIRED_MESSAGE } from "@/lib/internalReview";
import { isValidated } from "@/lib/internalReviewCore";
import { recordAuditForAccount, sessionActorId } from "@/lib/audit";
import { recordPublicationAudit, pageOfTarget, recordPostEdited, recordReviewRequested } from "@/lib/auditPost";

// PATCH : modifier texte/statut — DELETE : supprimer
// La clause where inclut toujours userId : un client ne touche que SES brouillons.

export async function PATCH(req, { params }) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });

  const { id } = await params;
  const { text, status, postId, scheduledAt, target, imageUrl, imagePrompt, videoUrl, youtubeUrl, mentions, poll, documentSlides, firstComment, firstCommentSent } = await req.json();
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

  // Programmation : date future obligatoire
  if (scheduledAt !== undefined && scheduledAt !== null) {
    const d = new Date(scheduledAt);
    if (isNaN(d) || d <= new Date()) {
      return NextResponse.json({ error: "La date de programmation doit être dans le futur." }, { status: 400 });
    }
  }
  if (target !== undefined && target !== "person" && target !== "instagram" && !/^urn:li:organization:\d+$/.test(target)) {
    return NextResponse.json({ error: "Compte de publication invalide." }, { status: 400 });
  }

  if (target !== undefined && !(await userOwnsTarget(userId, target))) {
    return NextResponse.json({ error: target === "instagram" ? "Connectez d'abord votre compte Instagram." : "Cette page n'est pas connectée à votre compte." }, { status: 400 });
  }

  // Validation interne : avec la règle active, un post non validé ne peut pas être programmé ; modifier un post validé annule sa validation
  let reviewData = {};
  // Texte avant modification : sert à ne tracer « texte modifié » que si le texte a réellement changé
  const textBefore = typeof text === "string" ? (await prisma.draft.findFirst({ where: { id, userId }, select: { text: true, status: true } })) : null;
  const rule = status === "programmé" || text !== undefined ? await reviewRuleFor(userId) : null;
  if (rule?.required) {
    const current = await prisma.draft.findFirst({ where: { id, userId }, select: { text: true, status: true, mentions: true, reviewState: true, reviewedTextHash: true, reviewFlow: true, clientApprovedAt: true } });
    if (current) {
      const newText = text !== undefined ? text : current.text;
      if (status === "programmé" && !isValidated({ ...current, text: newText }, rule.workflow)) {
        return NextResponse.json({ error: REVIEW_REQUIRED_MESSAGE, code: "review_required" }, { status: 403 });
      }
      if (text !== undefined && text !== current.text) {
        reviewData = { ...resetFieldsDb(), ...(current.status === "programmé" && status === undefined ? { status: "à valider", ...requestedFields("à valider") } : {}) };
      }
    }
  }

  const { count } = await prisma.draft.updateMany({
    where: { id, userId },
    data: {
      ...reviewData,
      ...(text !== undefined && { text }),
      ...(status !== undefined && { status }),
      ...requestedFields(status),
      ...(status === "publié" && { publishedAt: new Date() }),
      ...(postId !== undefined && { postId }),
      ...(scheduledAt !== undefined && { scheduledAt: scheduledAt ? new Date(scheduledAt) : null }),
      ...(target !== undefined && { target }),
      ...(mentions !== undefined && { mentions: mentions === null ? null : JSON.stringify(sanitizeMentions(typeof mentions === "string" ? (() => { try { return JSON.parse(mentions); } catch { return []; } })() : mentions)) }),
      ...(poll !== undefined && { poll: (() => { const c = cleanPoll(poll); return c ? JSON.stringify(c) : null; })() }),
      ...(documentSlides !== undefined && { documentSlides: (() => { const c = cleanSlides(documentSlides); return c.length ? JSON.stringify(c) : null; })() }),
      ...(firstComment !== undefined && { firstComment: typeof firstComment === "string" && firstComment.trim() ? firstComment.trim().slice(0, 1250) : null, ...(firstComment === null || !String(firstComment).trim() ? { firstCommentAt: null } : {}) }),
      ...(firstCommentSent === true && { firstCommentAt: new Date() }),
      ...(imageRef !== undefined && { imageUrl: imageRef }),
      ...(imagePrompt !== undefined && { imagePrompt }),
      ...(videoUrl !== undefined && { videoUrl }),
      ...(youtubeUrl !== undefined && { youtubeUrl: youtubeUrl ? youtubeWatchUrl(parseYouTubeId(youtubeUrl)) : null }),
      // Le message d'échec ne vaut plus dès que le post repart sur une autre voie (brouillon, validé, reprogrammé)
      ...(status !== undefined && status !== "erreur" && { publishError: null }),
    },
  });
  if (count === 0) return NextResponse.json({ error: "Brouillon introuvable." }, { status: 404 });
  if (status === "publié") void publishNetworkPostsForDraft(id); // publication manuelle sur LinkedIn : les autres réseaux choisis suivent
  // Qui fait quoi : texte modifié, validation demandée (une personne a passé le post « à valider », ou le texte a changé alors qu'il était programmé sous règle de validation)
  if (typeof text === "string" && textBefore && textBefore.text !== text) void (async () => recordPostEdited(userId, id, { actorId: await sessionActorId(req) }))();
  if (status === "à valider" || (reviewData && reviewData.status === "à valider")) void (async () => recordReviewRequested(userId, id, { actorId: await sessionActorId(req), cause: status === "à valider" ? undefined : "texte modifié" }))();
  // Journal d'audit de l'organisation (ne gêne jamais l'action) : programmation et publication manuelle, par la personne réellement connectée
  if (status === "publié" || status === "programmé") {
    void (async () => {
      const actorId = await sessionActorId(req);
      const d = await prisma.draft.findUnique({ where: { id } });
      if (status === "programmé") return recordAuditForAccount(userId, { actorId, kind: "post_scheduled", targetType: "post", targetId: id, meta: { pour: scheduledAt ?? null, compte: userId, ...(await pageOfTarget(userId, d?.target)) } });
      if (d) await recordPublicationAudit(d, "manuel", actorId);
    })();
  }
  // Post issu du plan éditorial d'une campagne : déplacé dans le calendrier, la ligne du plan suit
  if (scheduledAt) {
    const d = await prisma.draft.findFirst({ where: { id, userId }, select: { campaignPostId: true } });
    if (d?.campaignPostId) await prisma.campaignPost.update({ where: { id: d.campaignPostId }, data: { date: parisDay(new Date(scheduledAt)) } }).catch(() => {});
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req, { params }) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });

  const { id } = await params;
  // Brouillon relié à une proposition : on garde la trace de la suppression (journal d'exploitation) avant que le lien ne passe à « null »
  await recordRecoDraftDeletion(userId, id);
  const gone = await prisma.draft.findFirst({ where: { id, userId }, select: { status: true, target: true } });
  const { count } = await prisma.draft.deleteMany({ where: { id, userId } });
  if (count === 0) return NextResponse.json({ error: "Brouillon introuvable." }, { status: 404 });
  void (async () => recordAuditForAccount(userId, { actorId: await sessionActorId(req), kind: "post_deleted", targetType: "post", targetId: id, meta: { statut: gone?.status ?? null, compte: userId, ...(await pageOfTarget(userId, gone?.target)) } }))();
  return NextResponse.json({ ok: true });
}
