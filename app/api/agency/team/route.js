import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency, agencyLimits } from "@/lib/agency";
import { seatsUsed, createTeamInvite, teamInviteView, sendTeamInviteEmail, notifySeatsLimit, CONTACT_EMAIL } from "@/lib/agencyTeam";
import { isEmail, normalizeEmail } from "@/lib/invites";
import { recordAudit } from "@/lib/audit";
import { can, roleLabel, ASSIGNABLE_BY_OWNER, ASSIGNABLE_BY_ADMIN } from "@/lib/orgRoles";

// GET : l'équipe de l'agence (tous les utilisateurs de l'agence la voient) ; POST : inviter un collaborateur (propriétaire)
export async function GET(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const limits = await agencyLimits(auth.agencyId);
  const [members, invites, agency] = await Promise.all([
    prisma.agencyMember.findMany({ where: { agencyId: auth.agencyId }, orderBy: { createdAt: "asc" }, select: { userId: true, role: true, createdAt: true, user: { select: { name: true, email: true, totpEnabledAt: true } } } }),
    prisma.agencyInvite.findMany({ where: { agencyId: auth.agencyId, acceptedAt: null, revokedAt: null }, orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { name: true, restrictClients: true, requireTwoFactor: true } }),
  ]);
  return NextResponse.json({
    agency: agency?.name ?? "",
    restrict: Boolean(agency?.restrictClients), // cloisonnement : chaque collaborateur ne voit que les clients qui lui sont affectés
    me: { userId: auth.userId, role: auth.role, canManage: can(auth.role, "members.manage"), assignable: auth.role === "owner" ? ASSIGNABLE_BY_OWNER : can(auth.role, "members.manage") ? ASSIGNABLE_BY_ADMIN : [] },
    max: limits.users,
    plan: limits.planId,
    contactEmail: CONTACT_EMAIL,
    requireTwoFactor: Boolean(agency?.requireTwoFactor),
    members: members.map((m) => ({ userId: m.userId, role: m.role, roleLabel: roleLabel(m.role), twoFactor: can(auth.role, "security.manage") ? Boolean(m.user.totpEnabledAt) : null, name: m.user.name, email: m.user.email, since: m.createdAt })),
    invites: invites.map(teamInviteView).filter((i) => i.status === "pending"),
  });
}

export async function POST(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!can(auth.role, "members.manage")) return NextResponse.json({ error: "Seuls le propriétaire et les administrateurs de l'agence peuvent inviter un collaborateur." }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  if (!isEmail(body.email)) return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 400 });
  const email = normalizeEmail(body.email);
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    return NextResponse.json({ error: "Un compte existe déjà avec cette adresse : la personne doit utiliser une autre adresse." }, { status: 409 });
  }
  // Une relance de la même adresse ne prend pas de place en plus
  const again = await prisma.agencyInvite.count({ where: { agencyId: auth.agencyId, email, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } } });
  const limits = await agencyLimits(auth.agencyId);
  if (!again && (await seatsUsed(auth.agencyId)) >= limits.users) {
    await notifySeatsLimit({ agencyId: auth.agencyId, ownerId: auth.userId, limit: limits.users, offer: limits.planId === "entreprise" ? "Entreprise" : "Agence" }); // prévient l'équipe Vercéa, une seule fois par agence
    return NextResponse.json({ error: `${limits.planId === "entreprise" ? "Votre organisation" : "Votre agence"} compte déjà ${limits.users} utilisateurs (invitations en attente comprises). Au-delà, écrivez-nous à ${CONTACT_EMAIL}.`, code: "seats_limit" }, { status: 403 });
  }
  const [agency, me] = await Promise.all([
    prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { name: true } }),
    prisma.user.findUnique({ where: { id: auth.userId }, select: { name: true } }),
  ]);
  const invite = await createTeamInvite(auth.agencyId, email, auth.userId);
  void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "invite_sent", targetType: "invite", targetId: invite.id, meta: { email } });
  const emailSent = await sendTeamInviteEmail(invite, agency?.name ?? "l'agence", me?.name);
  return NextResponse.json({ invite: teamInviteView(invite), emailSent }, { status: 201 });
}
