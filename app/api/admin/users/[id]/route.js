import { NextResponse } from "next/server";
import { anonymizeAiCalls } from "@/lib/aiLedger";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { isPlanId, isAgencyPlan } from "@/lib/plans";
import { recordAudit } from "@/lib/audit";
import { pilotGrant } from "@/lib/pilotGrant";

// Gestion d'un compte client : suspendre/réactiver, changer le plan/rôle, prolonger l'accès, supprimer

export async function PATCH(req, { params }) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const data = {};

  // Suspension / réactivation (pas sur son propre compte)
  if (typeof body.disabled === "boolean") {
    if (id === admin.id) {
      return NextResponse.json({ error: "Impossible de suspendre votre propre compte." }, { status: 400 });
    }
    data.disabled = body.disabled;
  }

  // Accès au conseiller éditorial (utile quand l'accès est réservé à certains comptes)
  if (typeof body.advisorAccess === "boolean") data.advisorAccess = body.advisorAccess;

  // Changement de rôle (pas sur son propre compte)
  if (typeof body.role === "string") {
    if (!["user", "admin"].includes(body.role)) {
      return NextResponse.json({ error: "Rôle invalide." }, { status: 400 });
    }
    if (id === admin.id) {
      return NextResponse.json({ error: "Impossible de changer votre propre rôle." }, { status: 400 });
    }
    data.role = body.role;
  }

  // Changement de plan (autorisé sur tout compte, y compris le sien)
  if (typeof body.plan === "string") {
    if (!isPlanId(body.plan)) {
      return NextResponse.json({ error: "Plan invalide." }, { status: 400 });
    }
    data.plan = body.plan;
    data.planUpdatedAt = new Date();
    // Un compte d'agence ne passe jamais par l'assistant de configuration (l'écran d'accueil de l'agence le remplace) : sans cette marque,
    // le passage à une autre offre l'ouvrirait comme s'il s'agissait d'un nouveau compte.
    const before = await prisma.user.findUnique({ where: { id }, select: { plan: true, onboardedAt: true } });
    if (isAgencyPlan(before?.plan) && !isAgencyPlan(body.plan) && !before.onboardedAt) data.onboardedAt = new Date();
  }

  // Prolongation de l'accès offert ou de l'essai : N jours de plus, à partir de la fin actuelle (ou d'aujourd'hui si elle est passée)
  if (body.extendDays != null) {
    const days = Number(body.extendDays);
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      return NextResponse.json({ error: "Durée invalide (1 à 365 jours)." }, { status: 400 });
    }
    const u = await prisma.user.findUnique({ where: { id }, select: { trialEndsAt: true } });
    if (!u) return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
    const from = u.trialEndsAt && u.trialEndsAt.getTime() > Date.now() ? u.trialEndsAt.getTime() : Date.now();
    data.trialEndsAt = new Date(from + days * 86400000);
  }

  // Pilote Entreprise : offre + accès offert pour une durée, en une seule opération (sans Stripe). L'e-mail de fin d'accès existant prévient avant la coupure.
  let pilot = null;
  if (body.pilotDays != null) {
    pilot = pilotGrant(body.pilotDays);
    if (!pilot.ok) return NextResponse.json({ error: pilot.error }, { status: 400 });
    const target = await prisma.user.findUnique({ where: { id }, select: { id: true, agencyId: true, plan: true } });
    if (!target) return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
    if (target.agencyId) return NextResponse.json({ error: "Ce compte est géré par une organisation : attribuez le pilote au propriétaire de l'organisation." }, { status: 400 });
    Object.assign(data, pilot.data);
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Aucune modification fournie." }, { status: 400 });
  }

  await prisma.user.update({ where: { id }, data });
  if (pilot) {
    // Journal de l'organisation (s'il en existe déjà une) : l'auteur est l'administration de Vercéa, pas un membre.
    const m = await prisma.agencyMember.findUnique({ where: { userId: id }, select: { agencyId: true } }).catch(() => null);
    if (m) void recordAudit({ agencyId: m.agencyId, actorId: admin.id, actorEmail: admin.email, kind: "plan_granted_by_admin", targetType: "plan", targetId: "entreprise", meta: { days: pilot.days, until: data.trialEndsAt.toISOString() } });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req, { params }) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 403 });

  const { id } = await params;
  if (id === admin.id) {
    return NextResponse.json({ error: "Impossible de supprimer votre propre compte." }, { status: 400 });
  }
  // Cascade Prisma : drafts, campagnes, sources, usage, tokens LinkedIn
  await anonymizeAiCalls(id).catch(() => {}); // registre de consommation IA : plus aucun lien avec la personne
  await prisma.user.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
