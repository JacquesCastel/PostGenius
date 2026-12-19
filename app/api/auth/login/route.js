import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { createTwoFactorChallenge } from "@/lib/session";
import { rateLimit, clientIp } from "@/lib/ratelimit";
import { loginSuccess } from "@/lib/loginSuccess";

export async function POST(req) {
  if (!rateLimit(`login:${clientIp(req)}`, { limit: 10, windowMs: 60_000 })) {
    return NextResponse.json({ error: "Trop de tentatives. Réessayez dans une minute." }, { status: 429 });
  }
  const { email, password } = await req.json();

  const user = await prisma.user.findUnique({ where: { email: String(email ?? "").trim().toLowerCase() } });
  // Message identique que l'email existe ou non (évite l'énumération de comptes)
  if (!user || !(await bcrypt.compare(password ?? "", user.password))) {
    return NextResponse.json({ error: "Email ou mot de passe incorrect." }, { status: 401 });
  }
  if (user.disabled) {
    return NextResponse.json({ error: "Ce compte a été suspendu. Contactez le support." }, { status: 403 });
  }

  // Double authentification activée : aucune session tant que le code n'est pas donné (POST /api/auth/two-factor). Le défi dure 5 minutes.
  if (user.totpEnabledAt && user.totpSecret) {
    return NextResponse.json({ twoFactor: true, challenge: await createTwoFactorChallenge(user.id) });
  }
  return loginSuccess(user);
}
