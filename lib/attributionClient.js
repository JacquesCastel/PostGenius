import { attributionFromSearch } from "./attribution.js";

// Origine de la visite, gardée EN MÉMOIRE seulement (une variable du navigateur, perdue au rechargement de la page) :
// ni cookie, ni stockage local. Elle suit la personne d'une page publique à l'écran d'inscription tant qu'elle navigue sans recharger.
let memoire = null;

export function rememberAttribution(search) {
  const a = attributionFromSearch(search);
  if (a) memoire = a;
}

// L'adresse actuelle prime ; sinon ce qui a été retenu plus tôt dans la visite
export function currentAttribution(search) {
  return attributionFromSearch(search) || memoire;
}
