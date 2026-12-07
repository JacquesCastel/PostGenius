import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { getUserId, getSessionData, SESSION_COOKIE } from "@/lib/session";
import { anonymizeAiCalls } from "@/lib/aiLedger";
import { collectAccountData, exclusiveFiles, deleteFiles } from "@/lib/accountData";
import { stripe, stripeConfigured } from "@/lib/stripe";
import { rateLimit } from "@/lib/ratelimit";
import { deleteJob } from "@/lib/mediaJobs";

// Suppression définitive du compte, en libre-service. Protections :
//  - il faut être la personne connectée (pas la vue support, pas la vue d'un client d'agence) ;
//  - mot de passe actuel ET mot « SUPPRIMER » saisis (corps : { password, confirm }) ;
//  - refusée pour un administrateur, pour le propriétaire d'une agence (il doit d'abord supprimer ou transférer l'agence : elle porte
//    des clients) et pour un compte client géré par une agence ;
//  - un abonnement Stripe actif est résilié d'abord ; si la résiliation échoue, rien n'est supprimé.
// Effets : le compte et ses données (suppression en cascade), ses fichiers, le lien avec le registre de consommation IA (anonymisé).
export const dynamic = "force-dynamic";
const CONFIRM_WORD = "SUPPRIMER";

export async function DELETE(req) {
  const session = await getSessionData(req);
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  if (session?.support || (session?.clientId && session.clientId !== userId)) {
    return NextResponse.json({ error: "La suppression se fait depuis votre propre compte, hors vue support ou vue client." }, { status: 403 });
  }
  if (!rateLimit(`account-delete:${userId}`, { limit: 5, windowMs: 3600_000 })) {
    return NextResponse.json({ error: "Trop de tentatives. Réessayez plus tard." }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  if (String(body.confirm ?? "").trim() !== CONFIRM_WORD) {
    return NextResponse.json({ error: `Saisissez le mot ${CONFIRM_WORD} pour confirmer.`, code: "confirm_required" }, { status: 400 });
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, password: true, role: true, agencyId: true, stripeSubscriptionId: true, subscriptionStatus: true, agencyMembership: { select: { role: true } } },
  });
  if (!user) return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
  if (!(await bcrypt.compare(String(body.password ?? ""), user.password))) {
    return NextResponse.json({ error: "Mot de passe incorrect.", code: "bad_password" }, { status: 403 });
  }
  if (user.role === "admin") return NextResponse.json({ error: "Un compte administrateur ne peut pas se supprimer lui-même : contactez le support.", code: "admin" }, { status: 403 });
  if (user.agencyMembership?.role === "owner") {
    return NextResponse.json({ error: "Vous êtes propriétaire d'une agence : elle porte des clients. Contactez le support pour la supprimer ou la transférer avant de supprimer votre compte.", code: "agency_owner" }, { status: 409 });
  }
  if (user.agencyId && !user.agencyMembership) {
    return NextResponse.json({ error: "Ce compte est géré par une agence : sa suppression passe par l'agence.", code: "agency_client" }, { status: 409 });
  }

  // Abonnement : résilié immédiatement, avant toute suppression
  if (user.stripeSubscriptionId && !["canceled", "incomplete_expired"].includes(user.subscriptionStatus ?? "")) {
    if (!stripeConfigured()) return NextResponse.json({ error: "Résiliation de l'abonnement impossible pour l'instant : contactez le support.", code: "billing_unavailable" }, { status: 503 });
    try { await stripe().subscriptions.cancel(user.stripeSubscriptionId); }
    catch (e) {
      if (e?.code !== "resource_missing") return NextResponse.json({ error: "La résiliation de l'abonnement a échoué : rien n'a été supprimé. Réessayez ou contactez le support.", code: "billing_failed" }, { status: 502 });
    }
  }

  const files = await exclusiveFiles(userId, await collectAccountData(userId)); // jamais un fichier référencé par un autre compte
  const jobs = await prisma.mediaJob.findMany({ where: { userId }, select: { id: true } }).catch(() => []);
  for (const j of jobs) await deleteJob(userId, j.id).catch(() => {}); // fichiers temporaires des transcriptions
  await anonymizeAiCalls(userId).catch(() => {});
  await prisma.user.delete({ where: { id: userId } });
  const removed = await deleteFiles(files);
  console.log(`[account] compte supprimé en libre-service (${removed} fichier(s), ${jobs.length} transcription(s))`);
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
