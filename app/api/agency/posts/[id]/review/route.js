import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency, clientScope } from "@/lib/agency";
import { can } from "@/lib/orgRoles";
import { recordAudit } from "@/lib/audit";
import { notifyAgency, clientLabel } from "@/lib/agencyNotify";
import { approvalFields, changesFields, REVIEW_NOTE_MAX } from "@/lib/internalReviewCore";
import { reviewRuleFor, clearFlowDb } from "@/lib/internalReview";
import { evaluate, canApproveStep, addApproval, validApprovals } from "@/lib/reviewWorkflowCore";
import { normalizeReason } from "@/lib/reviewReasons";

// POST { decision: "approve" | "changes", comment? } : une personne habilitée valide un post « à valider » (ou l'étape en cours de son circuit)
// ou demande une modification. Qui peut : propriétaire, administrateur, validateur, selon l'étape. Tant que la règle « aucun post sans validation »
// est désactivée, un éditeur peut aussi valider (comportement historique des agences). Une demande de modification exige un commentaire.
export async function POST(req, { params }) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const decision = body.decision;
  if (decision !== "approve" && decision !== "changes" && decision !== "urgent") return NextResponse.json({ error: "Décision inconnue." }, { status: 400 });
  const comment = typeof body.comment === "string" ? body.comment.trim() : "";
  if (decision === "changes" && !comment) return NextResponse.json({ error: "Dites ce qu'il faut modifier." }, { status: 400 });
  if (decision === "urgent" && !comment) return NextResponse.json({ error: "Dites pourquoi ce post est validé en urgence : la raison est inscrite dans le journal d'audit." }, { status: 400 });
  if (decision === "urgent" && !can(auth.role, "review.bypass")) return NextResponse.json({ error: "Seuls le propriétaire et les administrateurs peuvent valider en urgence.", code: "review_forbidden" }, { status: 403 });
  if (comment.length > REVIEW_NOTE_MAX) return NextResponse.json({ error: `Commentaire trop long (${REVIEW_NOTE_MAX} caractères au plus).` }, { status: 400 });

  const draft = await prisma.draft.findFirst({
    where: { id, user: clientScope(auth) },
    select: { id: true, status: true, postId: true, text: true, mentions: true, userId: true, reviewFlow: true, user: { select: { id: true, name: true, companyName: true } } },
  });
  if (!draft) return NextResponse.json({ error: "Post introuvable" }, { status: 404 });
  if (draft.status === "publié" || draft.postId) return NextResponse.json({ error: "Ce post est déjà publié" }, { status: 409 });
  if (draft.status !== "à valider") return NextResponse.json({ error: "Ce post n'est pas en attente de validation." }, { status: 409 });

  const rule = await reviewRuleFor(draft.userId);
  const actor = { userId: auth.userId, role: auth.role };
  const label = clientLabel(draft.user);
  const now = new Date();
  const circuit = rule.required && rule.workflow; // circuit à étapes, sinon validation simple

  // --- Demande de modification : possible pour qui peut valider l'étape en cours ; elle annule les approbations déjà données
  if (decision === "changes") {
    const ev = circuit ? evaluate(rule.workflow, draft) : null;
    const allowed = circuit
      ? ev.current && canApproveStep(ev.current.step, actor, [])
      : can(auth.role, "posts.review") || (!rule.required && can(auth.role, "posts.write"));
    if (!allowed) return NextResponse.json({ error: "Votre rôle ne permet pas de demander une modification sur ce post.", code: "review_forbidden" }, { status: 403 });
    const updated = await prisma.draft.update({ where: { id }, data: { ...changesFields(comment, auth.userId, now), reviewFlow: clearFlowDb() }, select: { id: true, status: true, reviewState: true } });
    void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "post_changes_requested", targetType: "post", targetId: id, meta: { client: draft.user.id, comment: comment.slice(0, 300), ...(normalizeReason(body.reason) ? { reason: normalizeReason(body.reason) } : {}), ...(ev?.current ? { step: ev.current.step.name } : {}) } });
    void notifyAgency({ agencyId: auth.agencyId, clientId: draft.user.id, kind: "review_changes", view: "queue", title: `Modification demandée pour ${label}`, body: comment.slice(0, 200) });
    return NextResponse.json({ draft: updated });
  }

  // --- Validation d'urgence : un administrateur valide sans passer par les étapes du circuit. Jamais silencieuse : raison obligatoire, journal d'audit, notification.
  if (decision === "urgent") {
    let flow;
    if (circuit) {
      flow = draft.reviewFlow;
      for (const step of rule.workflow.steps) flow = addApproval({ ...draft, reviewFlow: flow }, step, auth.userId, now);
    }
    const data = { ...approvalFields(draft, auth.userId, now), reviewNote: `Validation d'urgence : ${comment}`.slice(0, REVIEW_NOTE_MAX), status: "programmé", publishError: null, clientFeedback: null, clientFeedbackAt: null, ...(circuit ? { reviewFlow: flow } : {}) };
    const updated = await prisma.draft.update({ where: { id }, data, select: { id: true, status: true, reviewState: true, reviewedAt: true } });
    void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "post_urgent_validated", targetType: "post", targetId: id, meta: { client: draft.user.id, comment: comment.slice(0, 300), ...(circuit ? { steps: rule.workflow.steps.length } : {}) } });
    void notifyAgency({ agencyId: auth.agencyId, clientId: draft.user.id, kind: "review_approved", view: "queue", title: `Validation d'urgence pour ${label}`, body: comment.slice(0, 200) });
    return NextResponse.json({ draft: updated, progress: circuit ? { index: rule.workflow.steps.length, total: rule.workflow.steps.length, complete: true, current: null } : null });
  }

  // --- Validation
  if (!circuit) {
    const allowed = can(auth.role, "posts.review") || (!rule.required && can(auth.role, "posts.write"));
    if (!allowed) return NextResponse.json({ error: "Votre rôle ne permet pas de valider un post.", code: "review_forbidden" }, { status: 403 });
    const updated = await prisma.draft.update({ where: { id }, data: { ...approvalFields(draft, auth.userId, now), status: "programmé", publishError: null, clientFeedback: null, clientFeedbackAt: null }, select: { id: true, status: true, reviewState: true, reviewedAt: true } });
    void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "post_validated", targetType: "post", targetId: id, meta: { client: draft.user.id } });
    void notifyAgency({ agencyId: auth.agencyId, clientId: draft.user.id, kind: "review_approved", view: "queue", title: `Post validé pour ${label}`, body: null });
    return NextResponse.json({ draft: updated });
  }

  const ev = evaluate(rule.workflow, draft);
  if (ev.complete) return NextResponse.json({ error: "Toutes les étapes sont déjà validées." }, { status: 409 });
  const step = ev.current.step;
  if (step.role === "external") {
    return NextResponse.json({ error: `L'étape « ${step.name} » est validée par une personne extérieure, depuis son lien privé. Un administrateur peut valider en urgence si besoin.`, code: "review_external" }, { status: 403 });
  }
  if (!canApproveStep(step, actor, validApprovals(draft))) {
    return NextResponse.json({ error: `Vous ne pouvez pas valider l'étape « ${step.name} »${validApprovals(draft).some((a) => a.step === step.id && a.by === auth.userId) ? " : vous l'avez déjà validée" : ""}.`, code: "review_forbidden" }, { status: 403 });
  }
  const flow = addApproval(draft, step, auth.userId, now);
  const after = evaluate(rule.workflow, { ...draft, reviewFlow: flow });
  const data = after.complete
    ? { reviewFlow: flow, ...approvalFields(draft, auth.userId, now), status: "programmé", publishError: null, clientFeedback: null, clientFeedbackAt: null }
    : { reviewFlow: flow, reviewState: null, reviewNote: null }; // étape suivante : le post reste « à valider »
  const updated = await prisma.draft.update({ where: { id }, data, select: { id: true, status: true, reviewState: true, reviewedAt: true } });
  void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "post_validated", targetType: "post", targetId: id, meta: { client: draft.user.id, step: step.name, complete: after.complete } });
  if (after.complete) {
    void notifyAgency({ agencyId: auth.agencyId, clientId: draft.user.id, kind: "review_approved", view: "queue", title: `Post validé pour ${label}`, body: `Toutes les étapes sont validées (${after.total}).` });
  } else {
    const next = after.current.step;
    const to = next.userIds.length ? next.userIds : await reviewersOfStep(auth.agencyId, next);
    void notifyAgency({ agencyId: auth.agencyId, clientId: draft.user.id, kind: "review_step", view: "queue", userIds: to, title: `Étape « ${next.name} » à valider pour ${label}`, body: `Étape ${after.index} sur ${after.total}.` });
  }
  return NextResponse.json({ draft: updated, progress: { index: after.index, total: after.total, complete: after.complete, current: after.current?.step.name ?? null } });
}

// Personnes qui peuvent valider une étape sans désignation : membres dont le rôle suffit
async function reviewersOfStep(agencyId, step) {
  const members = await prisma.agencyMember.findMany({ where: { agencyId }, select: { userId: true, role: true } });
  return members.filter((m) => canApproveStep({ ...step, userIds: [] }, { userId: m.userId, role: m.role }, [])).map((m) => m.userId);
}
