// Montant du prochain renouvellement d'une organisation Entreprise : forfait + places en plus. Module pur (testable avec node seul).
// Règle : forfait 149 € HT/mois (3 places incluses), auteur en plus 49 €/mois, validateur ou lecteur en plus 15 €/mois ;
// facturation annuelle = 9 mois sur 12 (même règle que les autres offres).
import { extraSeats, SEAT_PRICES } from "./entrepriseSeats.js";

export function renewalAmount({ basePrice, roles, interval = "month" }) {
  const extra = extraSeats(roles);
  const monthly = Number(basePrice) + extra.author * SEAT_PRICES.author + extra.validator * SEAT_PRICES.validator;
  const months = interval === "year" ? 9 : 1;
  return { extra, monthly, amount: monthly * months, interval: interval === "year" ? "year" : "month" };
}
