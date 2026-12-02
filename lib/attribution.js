// Origine d'une inscription : paramètres de lien utm_source, utm_campaign (ou ref à la place de utm_source).
// PUR : sert côté navigateur et côté serveur. Aucune donnée personnelle : seulement le nom du canal et de la campagne choisis par l'éditeur du lien.
const clean = (v) => {
  const s = String(v ?? "").trim().toLowerCase().replace(/[^a-z0-9_.\-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  return s || null;
};

// Entrée : { source, campaign } ou { utm_source, utm_campaign, ref }. Sortie : { source, campaign } ou null s'il n'y a pas de source.
export function cleanAttribution(raw) {
  if (!raw || typeof raw !== "object") return null;
  const source = clean(raw.source ?? raw.utm_source ?? raw.ref);
  if (!source) return null;
  return { source, campaign: clean(raw.campaign ?? raw.utm_campaign) };
}

// À partir de « ?utm_source=linkedin&utm_campaign=lancement »
export function attributionFromSearch(search) {
  try {
    const p = new URLSearchParams(search || "");
    return cleanAttribution({ utm_source: p.get("utm_source"), utm_campaign: p.get("utm_campaign"), ref: p.get("ref") });
  } catch {
    return null;
  }
}

// Libellé affiché dans l'administration : « source / campagne », ou « source » seule
export const attributionLabel = (source, campaign) => (source ? (campaign ? `${source} / ${campaign}` : source) : null);
