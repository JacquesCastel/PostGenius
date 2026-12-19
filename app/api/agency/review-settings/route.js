import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency } from "@/lib/agency";
import { can } from "@/lib/orgRoles";
import { Prisma } from "@prisma/client";
import { recordAudit } from "@/lib/audit";
import { normalizeWorkflow, DEFAULT_STEP, STEP_ROLES, STEP_MODES, STEP_CONDITIONS, MAX_STEPS } from "@/lib/reviewWorkflowCore";

// GET : la règle « aucun post ne part sans validation » et le circuit de validation (tous les membres les voient, avec les personnes qui peuvent valider).
// PATCH { required?: boolean, workflow?: { steps } | null } : propriétaire ou administrateur. workflow null = validation simple en une étape.
export async function GET(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const [ag, members] = await Promise.all([
    prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { requireInternalReview: true, reviewWorkflow: true } }),
    prisma.agencyMember.findMany({ where: { agencyId: auth.agencyId }, select: { userId: true, role: true, user: { select: { name: true, email: true } } } }),
  ]);
  const wf = ag?.reviewWorkflow ? normalizeWorkflow(ag.reviewWorkflow).workflow ?? null : null;
  return NextResponse.json({
    required: Boolean(ag?.requireInternalReview),
    canConfigure: can(auth.role, "review.configure"),
    workflow: wf,
    defaultStep: DEFAULT_STEP,
    options: { roles: STEP_ROLES, modes: STEP_MODES, conditions: STEP_CONDITIONS, maxSteps: MAX_STEPS },
    reviewers: members.filter((m) => can(m.role, "posts.review")).map((m) => ({ userId: m.userId, name: m.user.name || m.user.email, role: m.role })),
  });
}

export async function PATCH(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!can(auth.role, "review.configure")) return NextResponse.json({ error: "Réservé au propriétaire et aux administrateurs." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const hasRequired = body.required !== undefined;
  const hasWorkflow = body.workflow !== undefined;
  if (!hasRequired && !hasWorkflow) return NextResponse.json({ error: "Rien à modifier." }, { status: 400 });
  if (hasRequired && typeof body.required !== "boolean") return NextResponse.json({ error: "Valeur attendue : required (vrai ou faux)." }, { status: 400 });

  const data = {};
  let workflow;
  if (hasWorkflow) {
    if (body.workflow === null) workflow = null;
    else {
      const n = normalizeWorkflow(body.workflow);
      if (n.error) return NextResponse.json({ error: n.error }, { status: 400 });
      // Les personnes désignées doivent être des membres de l'organisation qui ont le droit de valider
      const members = await prisma.agencyMember.findMany({ where: { agencyId: auth.agencyId }, select: { userId: true, role: true } });
      const okIds = new Set(members.filter((m) => can(m.role, "posts.review")).map((m) => m.userId));
      for (const s of n.workflow.steps) {
        const bad = s.userIds.find((u) => !okIds.has(u));
        if (bad) return NextResponse.json({ error: `Étape « ${s.name} » : une personne désignée n'est pas membre de l'organisation ou ne peut pas valider.` }, { status: 400 });
      }
      workflow = n.workflow;
    }
    data.reviewWorkflow = workflow === null ? Prisma.DbNull : workflow;
  }
  const before = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { requireInternalReview: true } });
  if (hasRequired && Boolean(before?.requireInternalReview) !== body.required) data.requireInternalReview = body.required;
  if (Object.keys(data).length) {
    await prisma.agency.update({ where: { id: auth.agencyId }, data });
    if ("requireInternalReview" in data) void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "review_rule_changed", targetType: "agency", targetId: auth.agencyId, meta: { required: data.requireInternalReview } });
    if (hasWorkflow) void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "review_workflow_changed", targetType: "agency", targetId: auth.agencyId, meta: { steps: workflow ? workflow.steps.map((s) => s.name) : null } });
  }
  const now = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { requireInternalReview: true, reviewWorkflow: true } });
  return NextResponse.json({ required: Boolean(now?.requireInternalReview), workflow: now?.reviewWorkflow ?? null });
}
