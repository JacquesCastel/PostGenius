// Attribution d'un pilote Entreprise par l'administration : offre Entreprise + accès offert pour N jours, sans abonnement Stripe.
// Fonction pure (testable sans base) : renvoie les champs à écrire.
export const PILOT_MAX_DAYS = 365;

export function pilotGrant(rawDays, now = Date.now()) {
  const days = Number(rawDays);
  if (!Number.isInteger(days) || days < 1 || days > PILOT_MAX_DAYS) {
    return { ok: false, error: `Durée du pilote invalide (1 à ${PILOT_MAX_DAYS} jours).` };
  }
  const end = new Date(now + days * 86400000);
  return { ok: true, days, data: { plan: "entreprise", planUpdatedAt: new Date(now), trialEndsAt: end } };
}
