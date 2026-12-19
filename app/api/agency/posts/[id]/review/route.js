import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency, clientScope } from "@/lib/agency";
import { can } from "@/lib/orgRoles";
import { recordAudit } from "@/lib/audit";
import { notifyAgency, clientLabel } from "@/lib/agencyNotify";
import { approvalFields, changesFields, REVIEW_NOTE_MAX } from "@/lib/internalReviewCore";
import { reviewRequiredFor } from "@/lib/internalReview";

// POST { decision: "approve" | "changes", comment? } : une personne habilitée valide un post « à valider » ou demande une modification.
// Qui peut : propriétaire, administrateur, validateur. Tant que la règle « aucun post sans validation » est désactivée, un éditeur peut aussi valider
// (comportement historique des agences). Une demande de modification exige un commentaire.
export async function POST(req, { params }) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const decision = body.decision;
  if (decision !== "approve" && decision !== "changes") return NextResponse.json({ error: "Décision inconnue." }, { status: 400 });
  const comment = typeof body.comment === "string" ? body.comment.trim() : "";
  if (decision === "changes" && !comment) return NextResponse.json({ error: "Dites ce qu'il faut modifier." }, { status: 400 });
  if (comment.length > REVIEW_NOTE_MAX) return NextResponse.json({ error: `Commentaire trop long (${REVIEW_NOTE_MAX} caractères au plus).` }, { status: 400 });

  const draft = await prisma.draft.findFirst({
    where: { id, user: clientScope(auth) },
    select: { id: true, status: true, postId: true, text: true, userId: true, user: { select: { id: true, name: true, companyName: true } } },
  });
  if (!draft) return NextResponse.json({ error: "Post introuvable" }, { status: 404 });
  if (draft.status === "publié" || draft.postId) return NextResponse.json({ error: "Ce post est déjà publié" }, { status: 409 });
  if (draft.status !== "à valider") return NextResponse.json({ error: "Ce post n'est pas en attente de validation." }, { status: 409 });

  const required = await reviewRequiredFor(draft.userId);
  const allowed = can(auth.role, "posts.review") || (!required && can(auth.role, "posts.write"));
  if (!allowed) return NextResponse.json({ error: "Votre rôle ne permet pas de valider un post.", code: "review_forbidden" }, { status: 403 });

  const now = new Date();
  const data = decision === "approve"
    ? { ...approvalFields(draft, auth.userId, now), status: "programmé", publishError: null, clientFeedback: null, clientFeedbackAt: null }
    : { ...changesFields(comment, auth.userId, now) };
  const updated = await prisma.draft.update({ where: { id }, data, select: { id: true, status: true, reviewState: true, reviewedAt: true } });

  void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: decision === "approve" ? "post_validated" : "post_changes_requested", targetType: "post", targetId: id, meta: { client: draft.user.id, ...(comment ? { comment: comment.slice(0, 300) } : {}) } });
  void notifyAgency({
    agencyId: auth.agencyId, clientId: draft.user.id, kind: decision === "approve" ? "review_approved" : "review_changes", view: "queue",
    title: decision === "approve" ? `Post validé pour ${clientLabel(draft.user)}` : `Modification demandée pour ${clientLabel(draft.user)}`,
    body: comment ? comment.slice(0, 200) : null,
  });
  return NextResponse.json({ draft: updated });
}
