import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { etatJeton } from "@/lib/instagramToken";

// Renvoie le compte Instagram connecté (ou null).
export async function GET(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ account: null });

  const account = await prisma.instagramAccount.findUnique({
    where: { userId },
    select: { igUserId: true, igUsername: true, igName: true, igPicture: true, expiresAt: true },
  });
  if (!account) return NextResponse.json({ account: null });
  const { expiresAt, ...profil } = account;
  // « expire » : la personne doit reconnecter son compte ; le jeton lui-même ne sort jamais
  return NextResponse.json({ account: { ...profil, jeton: etatJeton(expiresAt).etat } });
}
