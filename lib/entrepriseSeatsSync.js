import { extraSeats, seatOperations } from "./entrepriseSeats.js";

const LIVE = ["active", "trialing", "past_due"];

// Aligne les lignes d'extension de l'abonnement Stripe sur les membres de l'organisation, avec prorata.
// Entrées injectées (client Stripe, lecture du plan d'un price ID) : testable avec un faux client. Ne lève jamais.
export async function syncSeatsCore({ owner, roles, client, planFromPriceId }) {
  try {
    if (owner?.plan !== "entreprise" || !owner.stripeSubscriptionId || !LIVE.includes(owner.subscriptionStatus || "")) return { skipped: "pas d'abonnement Entreprise" };
    const sub = await client.subscriptions.retrieve(owner.stripeSubscriptionId);
    if (!sub || !LIVE.includes(sub.status)) return { skipped: "abonnement non vivant" };
    const items = sub.items?.data ?? [];
    const base = items.find((i) => planFromPriceId(i.price?.id)?.plan === "entreprise");
    if (!base) return { skipped: "ligne du forfait introuvable" };
    const interval = planFromPriceId(base.price.id).interval;
    const ops = seatOperations(items, extraSeats(roles), interval);
    if (!ops.length) return { updated: false };
    await client.subscriptions.update(sub.id, { items: ops, proration_behavior: "create_prorations" });
    return { updated: true, ops };
  } catch (e) {
    console.error("[places] synchronisation Stripe impossible (rejouée par la tâche horaire) :", e?.message);
    return { error: String(e?.message ?? e) };
  }
}
