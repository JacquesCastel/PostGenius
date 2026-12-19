import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAgency } from "@/lib/agency";
import { can, canRemove } from "@/lib/orgRoles";
import { recordAudit } from "@/lib/audit";
import { clearSessionVersionCache } from "@/lib/sessionRevocation";

// DELETE : réinitialise la double authentification d'un membre qui a perdu son téléphone et ses codes de secours. Propriétaire ou administrateur ;
// un administrateur ne réinitialise ni le propriétaire ni un autre administrateur. Les sessions de la personne sont fermées ; si l'organisation
// impose la double authentification, elle devra la réactiver à sa prochaine connexion.
export async function DELETE(req, { params }) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!can(auth.role, "security.manage")) return NextResponse.json({ error: "Réservé au propriétaire et aux administrateurs." }, { status: 403 });
  const { id } = await params;
  if (id === auth.userId) return NextResponse.json({ error: "Désactivez votre propre double authentification depuis votre compte." }, { status: 400 });
  const member = await prisma.agencyMember.findFirst({ where: { agencyId: auth.agencyId, userId: id }, select: { role: true, user: { select: { email: true, totpEnabledAt: true } } } });
  if (!member) return NextResponse.json({ error: "Collaborateur introuvable." }, { status: 404 });
  if (!canRemove(auth.role, member.role)) return NextResponse.json({ error: "Vous n'avez pas le droit de réinitialiser cette personne." }, { status: 403 });
  if (!member.user.totpEnabledAt) return NextResponse.json({ error: "La double authentification n'est pas activée pour cette personne." }, { status: 409 });
  await prisma.user.update({ where: { id }, data: { totpSecret: null, totpEnabledAt: null, totpLastStep: null, totpRecovery: Prisma.DbNull, sessionVersion: { increment: 1 } } });
  clearSessionVersionCache(id);
  void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "two_factor_reset", targetType: "member", targetId: id, meta: { email: member.user.email } });
  return NextResponse.json({ ok: true });
}
