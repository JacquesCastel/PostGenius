// Référence d'image d'un brouillon : seule l'adresse d'une image enregistrée par l'application est acceptée
// (/api/images/<16 hex>.png, voir lib/image.js). Toute autre valeur (adresse externe, chemin, texte libre) est refusée.
const REF = /^\/api\/images\/[a-f0-9]{16}\.png$/;

// undefined = champ absent ; null ou "" = aucune image ; sinon la référence valide ; false = valeur refusée.
export function cleanImageRef(v) {
  if (v === undefined) return undefined;
  if (v === null || v === "") return null;
  return typeof v === "string" && REF.test(v) ? v : false;
}
