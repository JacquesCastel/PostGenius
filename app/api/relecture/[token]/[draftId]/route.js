import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { rateLimit, clientIp } from "@/lib/ratelimit";
import { recordAudit } from "@/lib/audit";
import { notifyAgency, clientLabel } from "@/lib/agencyNotify";
import { findExternalReviewer } from "@/lib/externalReview";
import { reviewRuleOfAgency } from "@/lib/internalReview";
import { ruleForAccount } from "@/lib/reviewCircuitsCore";
import { stepFor, COMMENT_MAX } from "@/lib/externalReviewCore";
import { evaluate, addApproval, externalActor } from "@/lib/reviewWorkflowCore";
import { approvalFields, changesFields } from "@/lib/internalReviewCore";
import { clearFlowDb } from "@/lib/internalReview";

// Public : la personne extérieure valide l'étape qui lui est confiée, ou demande une modification (commentaire obligatoire).
// Le contrôle est refait ici, à chaque appel : le post doit être « à valider » et son étape en cours confiée à CETTE personne.
export async function POST(req, { params }) {
  if (!rateLimit(`relecture-act:${clientIp(req)}`, { limit: 30, windowMs: 60_000 })) return NextResponse.json({ error: "Trop de requêtes. Réessayez dans une minute." }, { status: 429 });
  const { token, draftId } = await params;
  const { reviewer } = await findExternalReviewer(token);
  if (!reviewer) return NextResponse.json({ error: "Ce lien n'est plus valide. Demandez-en un nouveau à l'organisation." }, { status: 404 });
  const { action, comment } = await req.json().catch(() => ({}));
  if (action !== "approve" && action !== "changes") return NextResponse.json({ error: "Action invalide." }, { status: 400 });
  const note = String(comment ?? "").trim();
  if (action === "changes" && !note) return NextResponse.json({ error: "Précisez ce qu'il faut modifier." }, { status: 400 });
  if (note.length > COMMENT_MAX) return NextResponse.json({ error: `Commentaire trop long (${COMMENT_MAX} caractères au plus).` }, { status: 400 });

  const draft = await prisma.draft.findFirst({
    where: { id: String(draftId), status: "à valider", user: { agencyId: reviewer.agencyId } },
    select: { id: true, userId: true, text: true, mentions: true, reviewFlow: true, user: { select: { id: true, name: true, companyName: true } } },
  });
  if (!draft) return NextResponse.json({ error: "Ce post a déjà été traité ou n'existe plus.", code: "done" }, { status: 409 });
  const rule = ruleForAccount(await reviewRuleOfAgency(reviewer.agencyId), draft.userId);
  const hit = rule.required ? stepFor(rule.workflow, draft, reviewer.id) : null;
  if (!hit) return NextResponse.json({ error: "Ce post n'est pas (ou plus) à votre étape.", code: "done" }, { status: 409 });

  const actor = externalActor(reviewer.id);
  const now = new Date();
  const label = clientLabel(draft.user);
  const meta = { client: draft.user.id, step: hit.step.name, reviewer: reviewer.name };

  if (action === "changes") {
    await prisma.draft.update({ where: { id: draft.id }, data: { ...changesFields(note, null, now), reviewFlow: clearFlowDb() } });
    void recordAudit({ agencyId: reviewer.agencyId, actorId: actor, actorEmail: reviewer.email, kind: "post_external_changes", targetType: "post", targetId: draft.id, meta: { ...meta, comment: note.slice(0, 300) } });
    void notifyAgency({ agencyId: reviewer.agencyId, clientId: draft.user.id, kind: "review_changes", view: "queue", title: `${reviewer.name} (extérieur) demande une modification pour ${label}`, body: note.slice(0, 200) });
    return NextResponse.json({ ok: true });
  }

  const flow = addApproval(draft, hit.step, actor, now);
  const after = evaluate(rule.workflow, { ...draft, reviewFlow: flow });
  const data = after.complete
    ? { reviewFlow: flow, ...approvalFields(draft, null, now), status: "programmé", publishError: null, clientFeedback: null, clientFeedbackAt: null }
    : { reviewFlow: flow, reviewState: null, reviewNote: null };
  await prisma.draft.update({ where: { id: draft.id }, data });
  void recordAudit({ agencyId: reviewer.agencyId, actorId: actor, actorEmail: reviewer.email, kind: "post_external_validated", targetType: "post", targetId: draft.id, meta: { ...meta, complete: after.complete } });
  void notifyAgency({
    agencyId: reviewer.agencyId, clientId: draft.user.id, kind: after.complete ? "review_approved" : "review_step", view: "queue",
    title: after.complete ? `Post validé pour ${label}` : `${reviewer.name} (extérieur) a validé son étape pour ${label}`,
    body: after.complete ? `Toutes les étapes sont validées (${after.total}).` : `Étape suivante : « ${after.current?.step.name} ».`,
  });
  return NextResponse.json({ ok: true, complete: after.complete });
}
