import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSessionData, createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";
import { sessionClaimsFor } from "@/lib/sessionRevocation";
import { encryptToken, decryptToken } from "@/lib/crypto";
import { rateLimit } from "@/lib/ratelimit";
import { generateSecret, otpauthUri, verifyTotp, generateRecoveryCodes, hashRecoveryCode, RECOVERY_COUNT } from "@/lib/totp";
import { checkSecondFactor } from "@/lib/twoFactor";
import { recordAuditForUser } from "@/lib/audit";

// Double authentification du compte connecté (jamais d'un client ouvert en mode agence).
// GET : état. POST { action } : start (génère un secret en attente) | confirm { code } (active, rend les codes de secours, une seule fois)
// | disable { password, code } | recovery { password, code } (nouveaux codes de secours).

async function me(req) {
  const session = await getSessionData(req);
  if (!session?.userId || session.support) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, password: true, disabled: true, totpSecret: true, totpEnabledAt: true, totpLastStep: true, totpRecovery: true, agencyMembership: { select: { agency: { select: { requireTwoFactor: true } } } } },
  });
  return user && !user.disabled ? { user, session } : null;
}

const requiredByOrg = (u) => Boolean(u.agencyMembership?.agency?.requireTwoFactor);

// Nouveau cookie de session : les revendications changent (l'obligation d'activer tombe, ou revient)
async function withFreshSession(res, userId, session) {
  res.cookies.set(SESSION_COOKIE, await createSessionToken(userId, session.clientId ?? null, await sessionClaimsFor(userId)), sessionCookieOptions());
  return res;
}

export async function GET(req) {
  const ctx = await me(req);
  if (!ctx) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { user } = ctx;
  return NextResponse.json({
    enabled: Boolean(user.totpEnabledAt),
    enabledAt: user.totpEnabledAt,
    recoveryLeft: Array.isArray(user.totpRecovery) ? user.totpRecovery.length : 0,
    requiredByOrganization: requiredByOrg(user),
  });
}

export async function POST(req) {
  const ctx = await me(req);
  if (!ctx) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { user, session } = ctx;
  if (!rateLimit(`2fa-account:${user.id}`, { limit: 10, windowMs: 5 * 60_000 })) return NextResponse.json({ error: "Trop d'essais. Réessayez dans quelques minutes." }, { status: 429 });
  const body = await req.json().catch(() => ({}));

  if (body.action === "start") {
    if (user.totpEnabledAt) return NextResponse.json({ error: "La double authentification est déjà activée." }, { status: 409 });
    const secret = generateSecret();
    await prisma.user.update({ where: { id: user.id }, data: { totpSecret: encryptToken(secret), totpLastStep: null } });
    return NextResponse.json({ secret, otpauth: otpauthUri({ secret, account: user.email }) });
  }

  if (body.action === "confirm") {
    if (user.totpEnabledAt) return NextResponse.json({ error: "La double authentification est déjà activée." }, { status: 409 });
    const secret = user.totpSecret ? decryptToken(user.totpSecret) : null;
    if (!secret) return NextResponse.json({ error: "Commencez par générer un secret." }, { status: 400 });
    const v = verifyTotp(secret, body.code);
    if (!v.ok) return NextResponse.json({ error: "Code incorrect : vérifiez l'heure de votre téléphone et réessayez." }, { status: 400 });
    const codes = generateRecoveryCodes(RECOVERY_COUNT);
    await prisma.user.update({ where: { id: user.id }, data: { totpEnabledAt: new Date(), totpLastStep: v.step, totpRecovery: codes.map(hashRecoveryCode) } });
    void recordAuditForUser(user.id, { kind: "two_factor_enabled" });
    return withFreshSession(NextResponse.json({ ok: true, recoveryCodes: codes }), user.id, session);
  }

  // Les deux actions suivantes exigent le mot de passe ET un second facteur valable
  if (body.action === "disable" || body.action === "recovery") {
    if (!user.totpEnabledAt) return NextResponse.json({ error: "La double authentification n'est pas activée." }, { status: 409 });
    if (!(await bcrypt.compare(String(body.password ?? ""), user.password))) return NextResponse.json({ error: "Mot de passe incorrect." }, { status: 403 });
    if (body.action === "disable" && requiredByOrg(user)) return NextResponse.json({ error: "Votre organisation impose la double authentification : vous ne pouvez pas la désactiver." }, { status: 409 });
    const r = await checkSecondFactor(user, body.code);
    if (!r.ok) return NextResponse.json({ error: "Code incorrect." }, { status: 403 });
    if (body.action === "disable") {
      await prisma.user.update({ where: { id: user.id }, data: { totpSecret: null, totpEnabledAt: null, totpLastStep: null, totpRecovery: Prisma.DbNull } });
      void recordAuditForUser(user.id, { kind: "two_factor_disabled" });
      return withFreshSession(NextResponse.json({ ok: true }), user.id, session);
    }
    const codes = generateRecoveryCodes(RECOVERY_COUNT);
    await prisma.user.update({ where: { id: user.id }, data: { totpRecovery: codes.map(hashRecoveryCode) } });
    return NextResponse.json({ ok: true, recoveryCodes: codes });
  }
  return NextResponse.json({ error: "Action inconnue." }, { status: 400 });
}
