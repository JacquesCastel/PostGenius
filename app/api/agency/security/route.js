import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency } from "@/lib/agency";
import { can } from "@/lib/orgRoles";
import { recordAudit } from "@/lib/audit";
import { clearSessionVersionCache } from "@/lib/sessionRevocation";

// GET : la politique de sécurité de l'organisation (tous les membres la voient). PATCH { requireTwoFactor: boolean } : propriétaire ou administrateur.
export async function GET(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const [ag, members] = await Promise.all([
    prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { requireTwoFactor: true, aiKeysReadOnly: true } }),
    can(auth.role, "security.manage") ? prisma.agencyMember.findMany({ where: { agencyId: auth.agencyId }, select: { user: { select: { totpEnabledAt: true } } } }) : [],
  ]);
  return NextResponse.json({
    requireTwoFactor: Boolean(ag?.requireTwoFactor),
    aiKeysReadOnly: Boolean(ag?.aiKeysReadOnly),
    canConfigure: can(auth.role, "security.manage"),
    ...(members.length ? { twoFactorCount: members.filter((m) => m.user.totpEnabledAt).length, memberCount: members.length } : {}),
  });
}

export async function PATCH(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!can(auth.role, "security.manage")) return NextResponse.json({ error: "Réservé au propriétaire et aux administrateurs." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  // Clés d'accès IA en lecture seule pour toute l'organisation
  if (body.aiKeysReadOnly !== undefined) {
    if (typeof body.aiKeysReadOnly !== "boolean") return NextResponse.json({ error: "Valeur attendue : aiKeysReadOnly (vrai ou faux)." }, { status: 400 });
    await prisma.agency.update({ where: { id: auth.agencyId }, data: { aiKeysReadOnly: body.aiKeysReadOnly } });
    void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "ai_keys_policy_changed", targetType: "agency", targetId: auth.agencyId, meta: { readOnly: body.aiKeysReadOnly } });
    return NextResponse.json({ aiKeysReadOnly: body.aiKeysReadOnly });
  }
  if (typeof body.requireTwoFactor !== "boolean") return NextResponse.json({ error: "Valeur attendue : requireTwoFactor (vrai ou faux)." }, { status: 400 });

  const before = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { requireTwoFactor: true } });
  if (Boolean(before?.requireTwoFactor) === body.requireTwoFactor) return NextResponse.json({ requireTwoFactor: body.requireTwoFactor });

  if (body.requireTwoFactor) {
    // Garde-fou : la personne qui impose la règle l'a elle-même activée, sinon elle se fermerait la porte
    const me = await prisma.user.findUnique({ where: { id: auth.userId }, select: { totpEnabledAt: true } });
    if (!me?.totpEnabledAt) return NextResponse.json({ error: "Activez d'abord votre propre double authentification (Connexions et compte), avant de l'imposer à l'équipe.", code: "enable_yours_first" }, { status: 409 });
  }
  await prisma.agency.update({ where: { id: auth.agencyId }, data: { requireTwoFactor: body.requireTwoFactor } });
  // Les sessions des membres sans second facteur sont fermées : à la reconnexion, ils sont menés à l'activation (ou n'y sont plus tenus)
  const todo = await prisma.agencyMember.findMany({ where: { agencyId: auth.agencyId, user: { totpEnabledAt: null } }, select: { userId: true } });
  if (todo.length) {
    await prisma.user.updateMany({ where: { id: { in: todo.map((m) => m.userId) } }, data: { sessionVersion: { increment: 1 } } });
    for (const m of todo) clearSessionVersionCache(m.userId);
  }
  void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "two_factor_rule_changed", targetType: "agency", targetId: auth.agencyId, meta: { required: body.requireTwoFactor, sessionsClosed: todo.length } });
  return NextResponse.json({ requireTwoFactor: body.requireTwoFactor, sessionsClosed: todo.length });
}
