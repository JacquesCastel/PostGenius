import { can } from "@/lib/orgRoles";
import { entrepriseEnVente } from "@/lib/plans";
import { NextResponse } from "next/server";
import { sessionClaimsFor } from "@/lib/sessionRevocation";
import { prisma } from "@/lib/db";
import { getSessionData, clientAccessible } from "@/lib/session";
import { isAdminUser } from "@/lib/admin";
import { effectiveLimits } from "@/lib/quotas";
import { accessSubject } from "@/lib/agencyAccess";
import { logActiveOncePerDay } from "@/lib/activity";
import { needsEmailVerification } from "@/lib/accountSecurity";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

export async function GET(req) {
  const session = await getSessionData(req);
  if (!session?.userId) return NextResponse.json({ user: null });

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true, email: true, name: true, role: true, disabled: true,
      emailVerificationRequired: true, emailVerifiedAt: true, sessionVersion: true,
      plan: true, trialEndsAt: true, subscriptionStatus: true,
      subscriptionInterval: true, currentPeriodEnd: true, stripeCustomerId: true,
      cancelAtPeriodEnd: true, scheduledPlan: true, scheduledInterval: true, scheduledAt: true,
    },
  });
  if (!user || user.disabled) return NextResponse.json({ user: null });
  if (!session.support) void logActiveOncePerDay(user.id); // jour actif (pas en vue support : ce n'est pas l'utilisateur)

  // Vue support (admin en lecture seule sur un compte client) : on renvoie le
  // compte du client tel qu'il le verrait — offre, abonnement, sans droits admin.
  if (session.support && session.clientId) {
    const client = await prisma.user.findUnique({
      where: { id: session.clientId },
      select: {
        id: true, email: true, name: true, companyName: true,
        plan: true, trialEndsAt: true, subscriptionStatus: true,
        subscriptionInterval: true, currentPeriodEnd: true, stripeCustomerId: true,
      },
    });
    if (client) {
      return NextResponse.json({
        user: {
          id: client.id,
          email: client.email,
          name: client.name,
          isAdmin: false,
          isSuperAdmin: false,
          plan: client.plan,
          trialEndsAt: client.trialEndsAt,
          subscriptionStatus: client.subscriptionStatus,
          subscriptionInterval: client.subscriptionInterval,
          currentPeriodEnd: client.currentPeriodEnd,
          limits: await effectiveLimits(client.id, { pooled: false }),
          hasBilling: false, // pas d'accès au portail de facturation en vue support
          entrepriseOnSale: entrepriseEnVente(),
          billingEnabled: Boolean(process.env.STRIPE_SECRET_KEY),
        },
        impersonating: { id: client.id, name: client.name, companyName: client.companyName, email: client.email, support: true },
      });
    }
  }

  // Infos sur le client impersonné (mode agence)
  let impersonating = null;
  if (session.clientId && (await clientAccessible(session))) {
    const client = await prisma.user.findUnique({
      where: { id: session.clientId },
      select: { id: true, name: true, companyName: true, email: true, personalProfile: true },
    });
    if (client) impersonating = client;
  }

  // Limites du compte dont on voit les données : le client ouvert (mode agence), sinon le compte lui-même
  const limits = await effectiveLimits(impersonating?.id ?? user.id, { pooled: false }); // affichage : la part de la page

  const membership = await prisma.agencyMember.findUnique({ where: { userId: user.id }, select: { role: true, agency: { select: { coachShare: true, logoUrl: true, name: true } } } });
  const collaborator = Boolean(membership && membership.role !== "owner");
  // Un collaborateur n'a ni essai ni abonnement propres : son accès est celui du propriétaire de l'agence (écran de blocage compris)
  if (collaborator) {
    const subject = await accessSubject(user.id);
    if (subject?.viaAgency) {
      user.trialEndsAt = subject.trialEndsAt;
      user.subscriptionStatus = subject.subscriptionStatus;
      user.currentPeriodEnd = subject.currentPeriodEnd;
    }
  }

  const unverified = needsEmailVerification(user);
  const out = NextResponse.json({
    user: {
      id: user.id,
      twoFactorRequired: Boolean(session.mustEnroll2fa), // l'organisation impose la double authentification, pas encore activée
      emailUnverified: unverified, // adresse à confirmer : l'application affiche l'écran de confirmation
      agencyLogoUrl: membership?.agency?.logoUrl ?? null, // logo de l'organisation, affiché en haut à droite
      agencyName: membership?.agency?.name ?? null,
      agencyCoachShared: membership?.agency?.coachShare === "team", // les conseils du coach sont ouverts à toute l'équipe
      agencyResults: Boolean(membership && can(membership.role, "dashboard.read")), // propriétaire ou administrateur : écran « Résultats »
      agencyCollaborator: collaborator, // simple collaborateur : ni abonnement, ni charte de l'agence, ni création de client
      email: user.email,
      name: user.name,
      limits,
      isAdmin: isAdminUser(user),
      isSuperAdmin: user.role === "admin",
      plan: user.plan,
      trialEndsAt: user.trialEndsAt,
      subscriptionStatus: user.subscriptionStatus,
      subscriptionInterval: user.subscriptionInterval,
      currentPeriodEnd: user.currentPeriodEnd,
      cancelAtPeriodEnd: user.cancelAtPeriodEnd,
      scheduledPlan: user.scheduledPlan,
      scheduledInterval: user.scheduledInterval,
      scheduledAt: user.scheduledAt,
      hasBilling: Boolean(user.stripeCustomerId),
      billingEnabled: Boolean(process.env.STRIPE_SECRET_KEY),
      entrepriseOnSale: entrepriseEnVente(), // achat en ligne de l'offre Entreprise ouvert (ENTREPRISE_EN_VENTE) : sa carte apparaît dans Abonnement
    },
    impersonating, // null si pas en mode client
  });
  // Adresse confirmée depuis un autre navigateur ou onglet : le jeton de cette session porte encore l'indicateur « à confirmer », on le renouvelle.
  if (session.unverified && !unverified && !session.support && !session.clientId) {
    out.cookies.set(SESSION_COOKIE, await createSessionToken(user.id, null, await sessionClaimsFor(user.id)), sessionCookieOptions());
  }
  return out;
}
