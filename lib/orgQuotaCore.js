// Quotas mutualisés de l'offre Entreprise : les images IA et les minutes de média se partagent à l'échelle de l'organisation.
// Chaque page a sa part (la valeur de l'offre) ; la réserve commune est « part × nombre de pages » ; une seule page ne peut pas prendre plus de 3 fois sa part.
// Fonction pure. Le contrôle des quotas (lib/gating.js, gelé) compare « consommé ≥ limite » : on renvoie donc « consommé + ce qui reste autorisé »,
// ce qui laisse passer tant qu'il reste de la réserve et refuse dès qu'elle est épuisée, sans toucher au contrôle lui-même.
export const POOL_CAP_FACTOR = 3;

export function pooledLimit({ share, pages, usedByUser = 0, usedByOrg = 0, factor = POOL_CAP_FACTOR } = {}) {
  if (share == null) return null; // illimité
  if (!(share > 0) || !(pages > 0)) return share; // « non inclus » ou organisation sans page : pas de mutualisation
  const pool = share * pages;
  const cap = share * factor;
  const remaining = Math.max(0, Math.min(pool - usedByOrg, cap - usedByUser));
  return usedByUser + remaining;
}
