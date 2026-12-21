// Validation des paramètres de l'organisation (voir app/api/agency/settings/route.js).
// Valide et normalise un champ ; renvoie { value } ou { error }
export function cleanSetting(key, raw) {
  const v = typeof raw === "string" ? raw.trim() : raw == null ? "" : null;
  if (v === null) return { error: "Valeur texte attendue." };
  if (key === "name") return v.length < 1 || v.length > 120 ? { error: "Le nom de l'organisation est requis (120 caractères au plus)." } : { value: v };
  if (v === "") return { value: null };
  if (key === "billingAddress") return v.length > 500 ? { error: "Adresse trop longue (500 caractères au plus)." } : { value: v };
  if (v.length > 200) return { error: "Texte trop long (200 caractères au plus)." };
  if (key === "siret") {
    const d = v.replace(/[\s.]/g, "");
    return /^\d{14}$/.test(d) ? { value: d } : { error: "Le SIRET compte 14 chiffres." };
  }
  if (key === "vatNumber") {
    const t = v.replace(/[\s.]/g, "").toUpperCase();
    return /^[A-Z]{2}[A-Z0-9]{2,12}$/.test(t) ? { value: t } : { error: "Numéro de TVA intracommunautaire invalide (ex. FR12345678901)." };
  }
  if (key === "billingEmail") return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? { value: v } : { error: "Adresse e-mail de facturation invalide." };
  if (key === "website") {
    const u = /^https?:\/\//i.test(v) ? v : `https://${v}`;
    try { const x = new URL(u); return x.hostname.includes(".") ? { value: u } : { error: "Adresse du site invalide." }; } catch { return { error: "Adresse du site invalide." }; }
  }
  return { value: v };
}
