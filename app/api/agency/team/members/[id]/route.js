import { syncSeats } from "@/lib/seatsSync";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency } from "@/lib/agency";
import { recordAudit } from "@/lib/audit";
import { canAssign, canRemove, roleLabel } from "@/lib/orgRoles";
import { clearSessionVersionCache } from "@/lib/sessionRevocation";

// DELETE : retire un collaborateur de l'agence (propriétaire). Son compte reste, sans l'accès de l'agence : il perd aussitôt
// les clients (y compris une session déjà ouverte) et doit s'abonner pour continuer à son compte.
export async function DELETE(req, { params }) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  if (id === auth.userId) return NextResponse.json({ error: "Le propriétaire ne peut pas se retirer de l'agence." }, { status: 400 });
  const member = await prisma.agencyMember.findFirst({ where: { agencyId: auth.agencyId, userId: id }, select: { id: true, role: true, user: { select: { email: true } } } });
  if (!member || member.role === "owner") return NextResponse.json({ error: "Collaborateur introuvable." }, { status: 404 });
  if (!canRemove(auth.role, member.role)) return NextResponse.json({ error: "Vous n'avez pas le droit de retirer cette personne." }, { status: 403 });
  await prisma.$transaction([
    prisma.agencyMember.delete({ where: { id: member.id } }),
    // Plus d'accès offert par l'agence : essai terminé, offre ramenée au Pro (abonnement à souscrire)
    prisma.user.update({ where: { id }, data: { plan: "pro", trialEndsAt: new Date(), planUpdatedAt: new Date() } }),
  ]);
  void syncSeats(auth.agencyId); // places facturées (Entreprise) : prorata, jamais bloquant
  void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "member_removed", targetType: "member", targetId: id, meta: { email: member.user?.email ?? null, role: member.role } });
  return NextResponse.json({ ok: true });
}

// PATCH : change le rôle d'un collaborateur. Le propriétaire attribue tous les rôles sauf « propriétaire » ; un administrateur
// n'attribue que éditeur, validateur ou lecteur, et ne touche ni au propriétaire ni aux autres administrateurs.
// La version de session du compte est relevée : le changement s'applique à sa prochaine connexion, une session déjà ouverte est fermée.
export async function PATCH(req, { params }) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const role = String(body.role ?? "");
  if (id === auth.userId) return NextResponse.json({ error: "Vous ne pouvez pas changer votre propre rôle." }, { status: 400 });
  const member = await prisma.agencyMember.findFirst({ where: { agencyId: auth.agencyId, userId: id }, select: { id: true, role: true, user: { select: { email: true } } } });
  if (!member || member.role === "owner") return NextResponse.json({ error: "Collaborateur introuvable." }, { status: 404 });
  if (!canAssign(auth.role, member.role, role)) return NextResponse.json({ error: "Rôle non attribuable par vous à cette personne." }, { status: 403 });
  if (member.role === role) return NextResponse.json({ ok: true, role, roleLabel: roleLabel(role) });
  await prisma.$transaction([
    prisma.agencyMember.update({ where: { id: member.id }, data: { role } }),
    prisma.user.update({ where: { id }, data: { sessionVersion: { increment: 1 } } }),
  ]);
  clearSessionVersionCache(id);
  void syncSeats(auth.agencyId); // auteur ↔ validateur : le prix de la place change
  void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "role_changed", targetType: "member", targetId: id, meta: { email: member.user?.email ?? null, from: member.role, to: role } });
  return NextResponse.json({ ok: true, role, roleLabel: roleLabel(role) });
}
