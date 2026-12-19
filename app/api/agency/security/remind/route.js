import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency } from "@/lib/agency";
import { can } from "@/lib/orgRoles";
import { recordAudit } from "@/lib/audit";
import { sendTeamMails, twoFactorReminderMail } from "@/lib/teamEmails";

const COOLDOWN_MS = 60 * 60 * 1000; // une relance par heure et par organisation

// POST : relance par e-mail les membres qui n'ont pas activé la double authentification. Propriétaire ou administrateur.
export async function POST(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!can(auth.role, "security.manage")) return NextResponse.json({ error: "Réservé au propriétaire et aux administrateurs." }, { status: 403 });
  const recent = await prisma.auditEvent.findFirst({ where: { agencyId: auth.agencyId, kind: "two_factor_reminder_sent", createdAt: { gt: new Date(Date.now() - COOLDOWN_MS) } }, select: { id: true } });
  if (recent) return NextResponse.json({ error: "Une relance vient d'être envoyée : réessayez dans une heure.", code: "cooldown" }, { status: 429 });
  const todo = await prisma.agencyMember.findMany({ where: { agencyId: auth.agencyId, userId: { not: auth.userId }, user: { totpEnabledAt: null } }, select: { userId: true } });
  if (!todo.length) return NextResponse.json({ sent: 0 });
  await sendTeamMails(todo.map((m) => m.userId), twoFactorReminderMail());
  void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "two_factor_reminder_sent", targetType: "agency", targetId: auth.agencyId, meta: { recipients: todo.length } });
  return NextResponse.json({ sent: todo.length });
}
