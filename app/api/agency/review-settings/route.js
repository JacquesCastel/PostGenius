import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency } from "@/lib/agency";
import { can } from "@/lib/orgRoles";
import { Prisma } from "@prisma/client";
import { recordAudit } from "@/lib/audit";
import { normalizeCircuits, withCircuit } from "@/lib/reviewCircuitsCore";
import { normalizeWorkflow, DEFAULT_STEP, STEP_ROLES, STEP_MODES, STEP_CONDITIONS, MAX_STEPS } from "@/lib/reviewWorkflowCore";

// GET : la règle « aucun post ne part sans validation » et le circuit de validation (tous les membres les voient, avec les personnes qui peuvent valider).
// PATCH { required?: boolean, workflow?: { steps } | null } : propriétaire ou administrateur. workflow null = validation simple en une étape.
export async function GET(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const canCfg = can(auth.role, "review.configure");
  const [ag, members, externals, pages] = await Promise.all([
    prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { requireInternalReview: true, reviewWorkflow: true, reviewCircuits: true } }),
    prisma.agencyMember.findMany({ where: { agencyId: auth.agencyId }, select: { userId: true, role: true, user: { select: { name: true, email: true } } } }),
    canCfg ? prisma.externalReviewer.findMany({ where: { agencyId: auth.agencyId, revokedAt: null }, select: { id: true, name: true }, orderBy: { createdAt: "asc" } }) : [],
    canCfg ? prisma.user.findMany({ where: { agencyId: auth.agencyId }, select: { id: true, name: true, companyName: true, email: true }, orderBy: { createdAt: "asc" }, take: 300 }) : [],
  ]);
  const wf = ag?.reviewWorkflow ? normalizeWorkflow(ag.reviewWorkflow).workflow ?? null : null;
  return NextResponse.json({
    required: Boolean(ag?.requireInternalReview),
    canConfigure: can(auth.role, "review.configure"),
    workflow: wf,
    circuits: normalizeCircuits(ag?.reviewCircuits), // circuits propres à une page ou une voix : { idDuCompte: { required?, steps? } }
    // Comptes pour lesquels on peut définir un circuit propre : les pages gérées, puis la voix de chaque membre
    accounts: canCfg ? [...pages.map((u) => ({ id: u.id, kind: "page", label: u.companyName || u.name || u.email })), ...members.map((m) => ({ id: m.userId, kind: "voice", label: m.user.name || m.user.email }))] : [],
    externals,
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
  // Circuit propre à un compte (page ou voix) : { account, circuit: { required?, steps? } | null } (null = revient au circuit par défaut)
  if (body.account !== undefined) return patchAccountCircuit(auth, body);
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
      const extOk = await activeExternalIds(auth.agencyId, n.workflow.steps);
      for (const s of n.workflow.steps) {
        if (s.role === "external" && !extOk.has(s.externalId)) return NextResponse.json({ error: `Étape « ${s.name} » : la personne extérieure désignée n'existe plus ou son lien est révoqué.` }, { status: 400 });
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

async function patchAccountCircuit(auth, body) {
  const account = String(body.account ?? "").slice(0, 60);
  if (!account || body.circuit === undefined) return NextResponse.json({ error: "Indiquez le compte et son circuit (ou null pour revenir au circuit par défaut)." }, { status: 400 });
  // Le compte doit être une page gérée par l'organisation ou la voix d'un de ses membres
  const [managed, member] = await Promise.all([
    prisma.user.findFirst({ where: { id: account, agencyId: auth.agencyId }, select: { id: true } }),
    prisma.agencyMember.findFirst({ where: { agencyId: auth.agencyId, userId: account }, select: { userId: true } }),
  ]);
  if (!managed && !member) return NextResponse.json({ error: "Ce compte n'appartient pas à l'organisation." }, { status: 404 });
  const members = await prisma.agencyMember.findMany({ where: { agencyId: auth.agencyId }, select: { userId: true, role: true } });
  const okIds = new Set(members.filter((m) => can(m.role, "posts.review")).map((m) => m.userId));
  const steps = body.circuit?.steps;
  if (Array.isArray(steps)) {
    const extOk = await activeExternalIds(auth.agencyId, steps);
    if (steps.some((s) => s?.role === "external" && !extOk.has(String(s.externalId ?? "")))) return NextResponse.json({ error: "Une personne extérieure désignée n'existe plus ou son lien est révoqué." }, { status: 400 });
  }
  if (Array.isArray(steps) && steps.some((s) => (Array.isArray(s?.userIds) ? s.userIds : []).some((u) => !okIds.has(u)))) {
    return NextResponse.json({ error: "Une personne désignée n'est pas membre de l'organisation ou ne peut pas valider." }, { status: 400 });
  }
  const ag = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { reviewCircuits: true } });
  const next = withCircuit(ag?.reviewCircuits, account, body.circuit);
  if (next.error) return NextResponse.json({ error: next.error }, { status: 400 });
  await prisma.agency.update({ where: { id: auth.agencyId }, data: { reviewCircuits: Object.keys(next.circuits).length ? next.circuits : Prisma.DbNull } });
  void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "review_workflow_changed", targetType: "agency", targetId: auth.agencyId, meta: { account, custom: body.circuit !== null, steps: next.circuits[account]?.steps?.map((s) => s.name) ?? null } });
  return NextResponse.json({ circuits: next.circuits });
}

// Personnes extérieures encore actives parmi celles que désignent ces étapes
async function activeExternalIds(agencyId, steps) {
  const ids = [...new Set((steps ?? []).filter((s) => s?.role === "external").map((s) => String(s.externalId ?? "")).filter(Boolean))];
  if (!ids.length) return new Set();
  const rows = await prisma.externalReviewer.findMany({ where: { agencyId, id: { in: ids }, revokedAt: null }, select: { id: true } });
  return new Set(rows.map((r) => r.id));
}
