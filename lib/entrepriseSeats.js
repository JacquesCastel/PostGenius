// Places de l'offre Entreprise facturées en plus du forfait. Module pur (aucune base, aucun Stripe) : testable avec node seul.
// Règle (docs/entreprise/proposition-formule-prix.md) : 3 places incluses, qui couvrent les auteurs d'abord ;
// auteur supplémentaire (propriétaire, administrateur, éditeur) 49 €/mois ; validateur ou lecteur supplémentaire 15 €/mois.

export const INCLUDED_SEATS = 3;
// Prix des places en plus (euros HT par mois) : source unique, affichée sur la page /entreprises ; les prix Stripe doivent y correspondre
export const SEAT_PRICES = { author: 49, validator: 15 };
export const ENTREPRISE_MAX_USERS = 25; // plafond d'utilisateurs d'une organisation Entreprise abonnée (au-delà : sur contact)
export const AUTHOR_ROLES = ["owner", "admin", "editor", "member"]; // « member » = éditeur (ancien nom)

// Variables d'environnement des prix Stripe des extensions (à créer dans Stripe par le gérant)
export const SEAT_PRICE_ENV = {
  author: { month: "STRIPE_PRICE_ENTREPRISE_AUTEUR_MONTH", year: "STRIPE_PRICE_ENTREPRISE_AUTEUR_YEAR" },
  validator: { month: "STRIPE_PRICE_ENTREPRISE_VALIDATEUR_MONTH", year: "STRIPE_PRICE_ENTREPRISE_VALIDATEUR_YEAR" },
};

export function seatPriceId(kind, interval, env = process.env) {
  const key = SEAT_PRICE_ENV[kind]?.[interval === "year" ? "year" : "month"];
  return key ? env[key] || null : null;
}

// Les quatre prix d'extension sont renseignés : sans eux, aucune place payante n'est accordée (le plafond reste à 3)
export function seatPricesConfigured(env = process.env) {
  return ["author", "validator"].every((k) => ["month", "year"].every((i) => seatPriceId(k, i, env)));
}

// Plafond d'utilisateurs d'une organisation Entreprise : 3 tant qu'elle n'a pas d'abonnement vivant ou que les prix d'extension manquent
export function entrepriseUserLimit({ subscriptionStatus, env = process.env } = {}) {
  const live = ["active", "trialing", "past_due"].includes(subscriptionStatus || "");
  return live && seatPricesConfigured(env) ? ENTREPRISE_MAX_USERS : INCLUDED_SEATS;
}

// Places à facturer en plus du forfait, d'après les rôles des membres (jamais négatif)
export function extraSeats(roles, included = INCLUDED_SEATS) {
  const authors = roles.filter((r) => AUTHOR_ROLES.includes(r)).length;
  const others = roles.length - authors;
  const freeLeft = Math.max(0, included - authors);
  return { authors, validators: others, author: Math.max(0, authors - included), validator: Math.max(0, others - freeLeft) };
}

// Opérations Stripe pour amener les lignes d'extension de l'abonnement aux quantités voulues (ligne créée, modifiée ou supprimée à 0)
export function seatOperations(items, wanted, interval, priceFor = seatPriceId) {
  const ops = [];
  for (const kind of ["author", "validator"]) {
    const price = priceFor(kind, interval);
    if (!price) continue; // prix non configuré : on ne touche à rien
    const qty = Math.max(0, Math.floor(Number(wanted?.[kind]) || 0));
    const existing = (items ?? []).find((i) => i.price?.id === price);
    if (existing) {
      if (qty === existing.quantity) continue;
      ops.push(qty > 0 ? { id: existing.id, quantity: qty } : { id: existing.id, deleted: true });
    } else if (qty > 0) {
      ops.push({ price, quantity: qty });
    }
  }
  return ops;
}

// Lignes d'extension à ajouter à un nouveau paiement (Checkout)
export function seatLineItems(wanted, interval, priceFor = seatPriceId) {
  return seatOperations([], wanted, interval, priceFor).map((o) => ({ price: o.price, quantity: o.quantity }));
}
