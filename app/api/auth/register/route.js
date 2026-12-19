import { syncSeats } from "@/lib/seatsSync";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";
import { rateLimit, clientIp } from "@/lib/ratelimit";
import { isPublicPlanId, DEFAULT_PLAN, TRIAL_DAYS } from "@/lib/plans";
import { sendWelcomeEmail } from "@/lib/lifecycleEmails";
import { notifyAgency } from "@/lib/agencyNotify";
import { memberJoinedMail } from "@/lib/teamEmails";
import { cleanAttribution } from "@/lib/attribution";
import { getFlags } from "@/lib/opsFlags";
import { needsEmailVerification, sessionClaims } from "@/lib/accountSecurity";
import { sendVerificationEmail } from "@/lib/emailVerification";
import { recordAudit } from "@/lib/audit";
import { sessionClaimsFor } from "@/lib/sessionRevocation";
import { INVITE_PLAN, INVITE_ACCESS_DAYS, inviteStatus, normalizeEmail } from "@/lib/invites";

export async function POST(req) {
  if (!rateLimit(`register:${clientIp(req)}`, { limit: 5, windowMs: 60_000 })) {
    return NextResponse.json({ error: "Trop de tentatives. Réessayez dans une minute." }, { status: 429 });
  }
  const { email, password, name, plan, invite, team, attribution } = await req.json();
  const attrib = cleanAttribution(attribution);

  if (!email?.includes("@") || !password || password.length < 8) {
    return NextResponse.json(
      { error: "Email valide et mot de passe d'au moins 8 caractères requis." },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) {
    return NextResponse.json({ error: "Un compte existe déjà avec cet email." }, { status: 409 });
  }

  // Inscriptions fermées par le super-admin : seules les invitations (test ou équipe) passent
  if (!team && !invite && (await getFlags()).signupsClosed) {
    return NextResponse.json({ error: "Les inscriptions sont fermées pour le moment. Si vous avez reçu une invitation, ouvrez le lien de votre e-mail." }, { status: 403 });
  }

  // Invitation à rejoindre une équipe d'agence : l'adresse doit être celle invitée ; le compte rejoint l'agence (accès de l'agence, sans abonnement)
  if (team) {
    const ti = /^[a-f0-9]{48}$/.test(String(team)) ? await prisma.agencyInvite.findUnique({ where: { token: team } }) : null;
    if (!ti || inviteStatus(ti) !== "pending") {
      return NextResponse.json({ error: "Cette invitation n'est plus valide. Demandez-en une nouvelle au propriétaire de l'agence." }, { status: 400 });
    }
    if (normalizeEmail(email) !== ti.email) {
      return NextResponse.json({ error: "Créez votre compte avec l'adresse e-mail qui a reçu l'invitation." }, { status: 400 });
    }
    const hash = await bcrypt.hash(password, 12);
    let member;
    try {
      member = await prisma.$transaction(async (tx) => {
        const claim = await tx.agencyInvite.updateMany({ where: { id: ti.id, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } }, data: { acceptedAt: new Date() } });
        if (claim.count !== 1) throw new Error("invitation-used");
        const created = await tx.user.create({ data: { emailVerifiedAt: new Date(), email: email.toLowerCase(), password: hash, name: name?.trim() || null, plan: "agence", planUpdatedAt: new Date(), onboardedAt: new Date() } });
        await tx.agencyMember.create({ data: { agencyId: ti.agencyId, userId: created.id, role: "member" } });
        await tx.agencyInvite.update({ where: { id: ti.id }, data: { acceptedUserId: created.id } });
        return created;
      });
    } catch (e) {
      if (e.message === "invitation-used") return NextResponse.json({ error: "Cette invitation a déjà été utilisée ou n'est plus valide." }, { status: 400 });
      throw e;
    }
    void syncSeats(ti.agencyId); // places facturées (Entreprise) : prorata, jamais bloquant
    void recordAudit({ agencyId: ti.agencyId, actorId: member.id, actorEmail: member.email, kind: "member_added", targetType: "member", targetId: member.id, meta: { role: "member", inviteId: ti.id } });
    // Le propriétaire est prévenu (cloche) : il lui reste à affecter des clients au nouveau membre
    const ownerRow = await prisma.agencyMember.findFirst({ where: { agencyId: ti.agencyId, role: "owner" }, select: { userId: true } });
    if (ownerRow) await notifyAgency({ agencyId: ti.agencyId, userIds: [ownerRow.userId], kind: "member_joined", view: "team", title: `${member.name || member.email} a rejoint l'équipe`, body: "Affectez-lui des clients pour qu'il puisse commencer.", email: memberJoinedMail(member.name || member.email) });
    const resTeam = NextResponse.json({ user: { id: member.id, email: member.email, name: member.name, plan: member.plan, trialEndsAt: null, billingEnabled: Boolean(process.env.STRIPE_SECRET_KEY) } });
    resTeam.cookies.set(SESSION_COOKIE, await createSessionToken(member.id, null, await sessionClaimsFor(member.id)), sessionCookieOptions());
    return resTeam;
  }

  // Invitation de test : l'adresse doit être celle invitée ; l'accès est offert (offre et durée fixes)
  let invitation = null;
  if (invite) {
    invitation = /^[a-f0-9]{48}$/.test(String(invite)) ? await prisma.invitation.findUnique({ where: { token: invite } }) : null;
    if (!invitation || inviteStatus(invitation) !== "pending") {
      return NextResponse.json({ error: "Cette invitation n'est plus valide. Demandez-en une nouvelle." }, { status: 400 });
    }
    if (normalizeEmail(email) !== invitation.email) {
      return NextResponse.json({ error: "Créez votre compte avec l'adresse e-mail qui a reçu l'invitation." }, { status: 400 });
    }
  }

  const chosenPlan = invitation ? INVITE_PLAN : isPublicPlanId(plan) ? plan : DEFAULT_PLAN;
  const trialEndsAt = new Date(Date.now() + (invitation ? INVITE_ACCESS_DAYS : TRIAL_DAYS) * 86400000);
  const passwordHash = await bcrypt.hash(password, 12);

  let user;
  if (invitation) {
    // L'invitation est « réclamée » avant la création du compte : un lien ne sert qu'une fois, même en cas de double clic
    try {
      user = await prisma.$transaction(async (tx) => {
        const claim = await tx.invitation.updateMany({
          where: { id: invitation.id, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
          data: { acceptedAt: new Date() },
        });
        if (claim.count !== 1) throw new Error("invitation-used");
        const created = await tx.user.create({
          data: { emailVerifiedAt: new Date(), email: email.toLowerCase(), password: passwordHash, name: name?.trim() || null, plan: chosenPlan, trialEndsAt, planUpdatedAt: new Date(), ...(attrib ? { signupSource: attrib.source, signupCampaign: attrib.campaign } : {}) },
        });
        await tx.invitation.update({ where: { id: invitation.id }, data: { acceptedUserId: created.id } });
        return created;
      });
    } catch (e) {
      if (e.message === "invitation-used") {
        return NextResponse.json({ error: "Cette invitation a déjà été utilisée ou n'est plus valide." }, { status: 400 });
      }
      throw e;
    }
  } else {
    user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        password: passwordHash,
        name: name?.trim() || null,
        plan: chosenPlan,
        trialEndsAt,
        planUpdatedAt: new Date(),
        emailVerificationRequired: true, // inscription libre : l'adresse doit être confirmée avant toute modification (middleware.js)
        ...(attrib ? { signupSource: attrib.source, signupCampaign: attrib.campaign } : {}),
      },
    });
  }

  // Email de bienvenue : sans attendre le SMTP, un échec ne doit jamais bloquer l'inscription
  sendWelcomeEmail(user).catch((e) => console.error("[lifecycle] bienvenue :", e.message));
  if (needsEmailVerification(user)) sendVerificationEmail(user).catch((e) => console.error("[verification]", e.message));

  const res = NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      plan: user.plan,
      trialEndsAt: user.trialEndsAt,
      subscriptionStatus: user.subscriptionStatus,
      subscriptionInterval: user.subscriptionInterval,
      currentPeriodEnd: user.currentPeriodEnd,
      hasBilling: Boolean(user.stripeCustomerId),
      billingEnabled: Boolean(process.env.STRIPE_SECRET_KEY),
      emailUnverified: needsEmailVerification(user),
    },
  });
  res.cookies.set(SESSION_COOKIE, await createSessionToken(user.id, null, sessionClaims(user)), sessionCookieOptions());
  return res;
}
