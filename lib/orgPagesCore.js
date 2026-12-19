// Plafond de pages LinkedIn d'une organisation (offre Entreprise : 5). Fonctions pures, testables sans base.
// Une page = une adresse (urn) distincte, comptée une seule fois même si plusieurs comptes de l'organisation la voient.
export const PAGES_CONTACT_MESSAGE = "Votre offre inclut 5 pages LinkedIn. Pour en ajouter, écrivez-nous.";

const urnOf = (p) => (p && typeof p.urn === "string" ? p.urn : null);

// others : urns déjà connectées sur les AUTRES comptes de l'organisation ; own : pages déjà enregistrées sur CE compte ;
// incoming : pages renvoyées par LinkedIn. Une page déjà connectée n'est jamais retirée par le plafond.
export function capPages({ limit, others = [], own = [], incoming = [] } = {}) {
  const list = incoming.filter(urnOf);
  if (limit == null || !Number.isFinite(limit)) return { kept: list, refused: [], used: new Set([...others, ...own.map(urnOf), ...list.map(urnOf)].filter(Boolean)).size };
  const known = new Set(others);
  const ownSet = new Set(own.map(urnOf).filter(Boolean));
  const kept = [];
  const refused = [];
  // 1) pages déjà connectées (ici ou ailleurs) : toujours conservées
  for (const p of list) if (known.has(p.urn) || ownSet.has(p.urn)) { kept.push(p); known.add(p.urn); }
  // 2) nouvelles pages : tant qu'il reste de la place
  for (const p of list) {
    if (kept.includes(p)) continue;
    if (known.size < limit) { kept.push(p); known.add(p.urn); } else refused.push(p);
  }
  // l'ordre de LinkedIn est conservé
  kept.sort((a, b) => list.indexOf(a) - list.indexOf(b));
  return { kept, refused, used: known.size };
}
