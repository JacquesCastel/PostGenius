import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";
import { getSessionData } from "@/lib/session";
import { needsEmailVerification } from "@/lib/accountSecurity";
import { sendVerificationEmail } from "@/lib/emailVerification";

// Renvoi du lien de confirmation (3 par heure et par compte). Réservé à la personne connectée avec un compte à confirmer.
export async function POST(req) {
  const session = await getSessionData(req);
  if (!session?.userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  if (!rateLimit(`resend-verification:${session.userId}`, { limit: 3, windowMs: 3600_000 })) {
    return NextResponse.json({ error: "Trop de demandes. Réessayez dans une heure." }, { status: 429 });
  }
  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user || !needsEmailVerification(user)) return NextResponse.json({ ok: true, alreadyVerified: true });
  await sendVerificationEmail(user);
  return NextResponse.json({ ok: true });
}
