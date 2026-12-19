import { requestedFields } from "@/lib/reviewRequested";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency, clientScope } from "@/lib/agency";
import { can } from "@/lib/orgRoles";
import { reviewRuleFor, resetFieldsDb } from "@/lib/internalReview";
import { approvalFields, isValidated } from "@/lib/internalReviewCore";
import { recordAudit } from "@/lib/audit";
import { recordPostEdited, recordReviewRequested } from "@/lib/auditPost";

// PATCH /api/agency/posts/:id — l'agence relit un post d'un de ses clients
// sans changer de compte : modifier le texte, ou le valider (à valider → programmé).
export async function PATCH(req, { params }) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  const draft = await prisma.draft.findFirst({
    where: { id, user: clientScope(auth) },
    select: { id: true, status: true, postId: true, userId: true, text: true, mentions: true, reviewState: true, reviewedTextHash: true, reviewFlow: true, clientApprovedAt: true },
  });
  if (!draft) return NextResponse.json({ error: "Post introuvable" }, { status: 404 });
  if (draft.status === "publié" || draft.postId) {
    return NextResponse.json({ error: "Ce post est déjà publié" }, { status: 409 });
  }

  const data = {};
  if (typeof body.text === "string") {
    const text = body.text.trim();
    if (!text) return NextResponse.json({ error: "Le texte est vide" }, { status: 400 });
    if (text.length > 3000) return NextResponse.json({ error: "Texte trop long" }, { status: 400 });
    data.text = text;
    data.clientFeedback = null; // la demande du client est prise en compte : le post lui est de nouveau soumis
    data.clientFeedbackAt = null;
    // Validation interne : modifier le texte annule la validation précédente ; si la règle est active, un post déjà programmé repasse « à valider »
    if (text !== draft.text) {
      Object.assign(data, resetFieldsDb());
      if (draft.status === "programmé" && (await reviewRuleFor(draft.userId)).required) Object.assign(data, { status: "à valider", ...requestedFields("à valider") });
    }
  }
  if (body.status !== undefined) {
    if (body.status !== "programmé" || draft.status !== "à valider") {
      return NextResponse.json({ error: "Changement de statut non autorisé" }, { status: 400 });
    }
    // Règle « aucun post sans validation » active : valider est une décision de validateur, et elle est enregistrée avec son auteur
    const rule = await reviewRuleFor(draft.userId);
    if (rule.required) {
      // Circuit à plusieurs étapes : la validation se fait étape par étape, par la route dédiée
      if (rule.workflow) return NextResponse.json({ error: "Ce post suit un circuit de validation : validez-le étape par étape depuis la relecture.", code: "use_review_route" }, { status: 409 });
      if (!can(auth.role, "posts.review")) return NextResponse.json({ error: "Votre rôle ne permet pas de valider un post.", code: "review_forbidden" }, { status: 403 });
      Object.assign(data, approvalFields({ text: data.text ?? draft.text }, auth.userId));
      void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "post_validated", targetType: "post", targetId: id, meta: { client: draft.userId } });
    }
    data.status = "programmé";
    data.publishError = null;
    data.clientFeedback = null;
    data.clientFeedbackAt = null;
  }
  // Reprogrammation depuis le planning : une nouvelle date (le post reste dans son statut ; un post en erreur redevient programmé)
  if (body.scheduledAt !== undefined) {
    const when = new Date(body.scheduledAt);
    if (Number.isNaN(when.getTime())) return NextResponse.json({ error: "Date invalide" }, { status: 400 });
    data.scheduledAt = when;
    if (draft.status === "erreur") {
      // Règle active et post non validé : il repart en validation, jamais directement en programmation
      const rule = await reviewRuleFor(draft.userId);
      const retenu = rule.required && (data.reviewState === null || !isValidated(draft, rule.workflow)); // texte modifié dans la même requête : validation annulée
      data.status = retenu ? "à valider" : "programmé";
      Object.assign(data, requestedFields(data.status));
      data.publishError = null;
    }
  }
  if (!Object.keys(data).length) return NextResponse.json({ error: "Rien à modifier" }, { status: 400 });

  const updated = await prisma.draft.update({ where: { id }, data, select: { id: true, status: true, text: true } });
  // Qui fait quoi : texte modifié et validation demandée, par la personne de l'équipe connectée
  if (data.text !== undefined && data.text !== draft.text) void recordPostEdited(draft.userId, id, { actorId: auth.userId });
  if (data.status === "à valider" && draft.status !== "à valider") void recordReviewRequested(draft.userId, id, { actorId: auth.userId, cause: data.text !== undefined ? "texte modifié" : "reprogrammation" });
  return NextResponse.json({ draft: updated });
}
