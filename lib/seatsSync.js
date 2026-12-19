import { prisma } from "./db";
import { stripe, stripeConfigured, planFromPriceId } from "./stripe";
import { syncSeatsCore } from "./entrepriseSeatsSync.js";

// Synchronise les places facturées d'une organisation Entreprise ; ne fait rien sans Stripe ni abonnement. Ne lève jamais.
export async function syncSeats(agencyId) {
  try {
    if (!agencyId || !stripeConfigured()) return { skipped: "Stripe non configuré" };
    const members = await prisma.agencyMember.findMany({ where: { agencyId }, select: { role: true, user: { select: { id: true, plan: true, stripeSubscriptionId: true, subscriptionStatus: true } } } });
    const owner = members.find((m) => m.role === "owner")?.user;
    if (owner?.plan !== "entreprise") return { skipped: "offre autre qu'Entreprise" };
    return await syncSeatsCore({ owner, roles: members.map((m) => m.role), client: stripe(), planFromPriceId });
  } catch (e) {
    console.error("[places]", e?.message);
    return { error: String(e?.message ?? e) };
  }
}

// Rejoue la synchronisation de toutes les organisations Entreprise abonnées (rattrape une erreur Stripe passagère)
export async function reconcileEntrepriseSeats() {
  if (!stripeConfigured()) return 0;
  const owners = await prisma.user.findMany({ where: { plan: "entreprise", stripeSubscriptionId: { not: null }, subscriptionStatus: { in: ["active", "trialing", "past_due"] } }, select: { agencyMembership: { select: { agencyId: true } } }, take: 200 });
  let n = 0;
  for (const o of owners) if (o.agencyMembership?.agencyId) { const r = await syncSeats(o.agencyMembership.agencyId); if (r.updated) n++; }
  return n;
}
