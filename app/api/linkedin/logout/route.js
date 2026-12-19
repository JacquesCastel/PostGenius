import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { recordAuditForAccount, sessionActorId } from "@/lib/audit";

// Déconnecte les comptes LinkedIn du client (efface les tokens en base)
export async function POST(req) {
  const userId = await getUserId(req);
  if (userId) {
    const { count } = await prisma.linkedInAccount.deleteMany({ where: { userId } });
    if (count > 0) void (async () => recordAuditForAccount(userId, { actorId: await sessionActorId(req), kind: "linkedin_disconnected", targetType: "account", targetId: userId }))();
  }
  return NextResponse.json({ ok: true });
}
