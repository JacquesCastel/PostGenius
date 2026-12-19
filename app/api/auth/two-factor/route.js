import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { readTwoFactorChallenge } from "@/lib/session";
import { rateLimit, clientIp } from "@/lib/ratelimit";
import { loginSuccess } from "@/lib/loginSuccess";
import { checkSecondFactor } from "@/lib/twoFactor";

// POST { challenge, code } : deuxième étape de la connexion. `code` : code de l'application (6 chiffres) ou code de secours.
// Cinq essais par compte et par tranche de cinq minutes, dix par adresse ; un code de l'application ne sert qu'une fois.
export async function POST(req) {
  if (!rateLimit(`2fa-ip:${clientIp(req)}`, { limit: 10, windowMs: 5 * 60_000 })) {
    return NextResponse.json({ error: "Trop de tentatives. Réessayez dans quelques minutes." }, { status: 429 });
  }
  const { challenge, code } = await req.json().catch(() => ({}));
  const userId = await readTwoFactorChallenge(challenge);
  if (!userId) return NextResponse.json({ error: "La connexion a expiré : reprenez depuis le début.", code: "challenge_expired" }, { status: 401 });
  if (!rateLimit(`2fa-user:${userId}`, { limit: 5, windowMs: 5 * 60_000 })) {
    return NextResponse.json({ error: "Trop d'essais pour ce compte. Réessayez dans quelques minutes." }, { status: 429 });
  }
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.disabled || !user.totpEnabledAt || !user.totpSecret) {
    return NextResponse.json({ error: "La connexion a expiré : reprenez depuis le début.", code: "challenge_expired" }, { status: 401 });
  }
  const r = await checkSecondFactor(user, code);
  if (!r.ok) return NextResponse.json({ error: "Code incorrect." }, { status: 401 });
  return loginSuccess(user, { via: r.via });
}
