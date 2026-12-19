import { NextResponse } from "next/server";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";
import { sessionClaimsFor } from "@/lib/sessionRevocation";
import { isAdminUser } from "@/lib/admin";
import { logActivity } from "@/lib/activity";
import { recordAuditForUser } from "@/lib/audit";
import { needsEmailVerification } from "@/lib/accountSecurity";

// Fin d'une connexion réussie (mot de passe, et second facteur s'il est activé) : journaux, réponse, cookie de session.
export async function loginSuccess(user, { via = "password" } = {}) {
  void logActivity(user.id, "login");
  void recordAuditForUser(user.id, { kind: "login", ...(via === "recovery" ? { meta: { via: "code_de_secours" } } : {}) });
  const claims = await sessionClaimsFor(user.id);
  const res = NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      isAdmin: isAdminUser(user),
      isSuperAdmin: user.role === "admin",
      plan: user.plan,
      trialEndsAt: user.trialEndsAt,
      subscriptionStatus: user.subscriptionStatus,
      subscriptionInterval: user.subscriptionInterval,
      currentPeriodEnd: user.currentPeriodEnd,
      hasBilling: Boolean(user.stripeCustomerId),
      billingEnabled: Boolean(process.env.STRIPE_SECRET_KEY),
      emailUnverified: needsEmailVerification(user), // sans cela, un compte non confirmé verrait l'application jusqu'au prochain rechargement
      twoFactorRequired: Boolean(claims.mustEnroll2fa), // l'organisation impose la double authentification : activation avant tout le reste
    },
  });
  res.cookies.set(SESSION_COOKIE, await createSessionToken(user.id, null, claims), sessionCookieOptions());
  return res;
}
