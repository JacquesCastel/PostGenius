import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency, clientScope } from "@/lib/agency";
import { reviewRuleOfAgency } from "@/lib/internalReview";
import { ruleForAccount } from "@/lib/reviewCircuitsCore";
import { evaluate } from "@/lib/reviewWorkflowCore";


// GET /api/agency/queue — posts à traiter (à valider, en erreur) de tous les clients
export async function GET(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  try {
    const drafts = await prisma.draft.findMany({
      where: {
        status: { in: ["à valider", "erreur"] },
        user: clientScope(auth),
      },
      select: {
        id: true, status: true, text: true, type: true, imageUrl: true,
        scheduledAt: true, publishError: true, createdAt: true, clientFeedback: true, clientFeedbackAt: true, reviewState: true, reviewNote: true, reviewedAt: true, mentions: true, reviewFlow: true,
        campaign: { select: { name: true } },
        user: { select: { id: true, name: true, companyName: true, linkedin: { select: { personName: true } } } },
      },
      orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
      take: 300,
    });
    const rule = await reviewRuleOfAgency(auth.agencyId);
    const items = drafts.map((d) => ({
      id: d.id, status: d.status, text: d.text, type: d.type, imageUrl: d.imageUrl,
      scheduledAt: d.scheduledAt, publishError: d.publishError, createdAt: d.createdAt,
      clientFeedback: d.clientFeedback, clientFeedbackAt: d.clientFeedbackAt,
      reviewState: d.reviewState, reviewNote: d.reviewNote, reviewedAt: d.reviewedAt,
      // Circuit à plusieurs étapes : où en est ce post (étape en cours, sur combien)
      progress: d.status === "à valider" ? (() => { const r = ruleForAccount(rule, d.user.id); if (!r.required || !r.workflow) return null; const ev = evaluate(r.workflow, d); return { index: ev.index, total: ev.total, current: ev.current?.step.name ?? null, complete: ev.complete }; })() : null,
      campaign: d.campaign,
      client: {
        id: d.user.id, name: d.user.name, companyName: d.user.companyName,
        linkedinConnected: Boolean(d.user.linkedin?.personName),
      },
    }));
    return NextResponse.json({
      items,
      toValidateCount: items.filter((i) => i.status === "à valider").length,
      errorCount: items.filter((i) => i.status === "erreur").length,
    });
  } catch (e) {
    console.error("GET /api/agency/queue:", e.message);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
