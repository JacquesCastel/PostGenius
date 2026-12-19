import { NextResponse } from "next/server";
import { sessionClaimsFor } from "@/lib/sessionRevocation";
import { prisma } from "@/lib/db";
import { rateLimit, clientIp } from "@/lib/ratelimit";
import { hashToken } from "@/lib/accountSecurity";
import { TRIAL_DAYS } from "@/lib/plans";
import { createSessionToken, getSessionData, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

// Confirmation d'adresse e-mail : le jeton du lien (usage unique, 48 h) active le compte. Pour un essai gratuit, la durée de l'essai
// démarre à la confirmation (14 jours pleins), pas à l'inscription.
export async function POST(req) {
  if (!rateLimit(`verify-email:${clientIp(req)}`, { limit: 20, windowMs: 15 * 60_000 })) {
    return NextResponse.json({ error: "Trop de tentatives. Réessayez plus tard." }, { status: 429 });
  }
  const { token } = await req.json().catch(() => ({}));
  if (!/^[a-f0-9]{64}$/.test(String(token ?? ""))) return NextResponse.json({ error: "Lien invalide." }, { status: 400 });

  const row = await prisma.emailVerificationToken.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } });
  if (!row || row.usedAt || row.expiresAt < new Date()) {
    return NextResponse.json({ error: "Ce lien a expiré ou a déjà été utilisé. Connectez-vous pour en recevoir un nouveau." }, { status: 400 });
  }

  const now = new Date();
  const onTrial = !row.user.stripeCustomerId && !row.user.subscriptionStatus;
  const claim = await prisma.emailVerificationToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: now } });
  if (claim.count !== 1) return NextResponse.json({ error: "Ce lien a déjà été utilisé." }, { status: 400 });
  const user = await prisma.user.update({
    where: { id: row.userId },
    data: { emailVerifiedAt: row.user.emailVerifiedAt ?? now, ...(onTrial && row.user.emailVerificationRequired ? { trialEndsAt: new Date(now.getTime() + TRIAL_DAYS * 86400000) } : {}) },
  });

  const res = NextResponse.json({ ok: true });
  // Si la personne est déjà connectée avec ce compte dans ce navigateur, on lui rend aussitôt une session complète.
  const session = await getSessionData(req);
  if (session?.userId === user.id && !session.clientId) {
    res.cookies.set(SESSION_COOKIE, await createSessionToken(user.id, null, await sessionClaimsFor(user.id)), sessionCookieOptions());
  }
  return res;
}
