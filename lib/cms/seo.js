// Éléments de référencement modifiables (administration → « Référencement »). Les valeurs du code (lib/cms/seoPages.js et les métadonnées de chaque
// page) restent la référence ; seuls les remplacements sont enregistrés (SiteContent, clé « seo » : { "/chemin": { title, description, noindex } }).
// Un champ vide ou absent = on garde le texte du code. Les fonctions pures (applySeo, validateSeo) se testent sans serveur.
import { SEO_PATHS } from "./seoPages.js";
import { problemesContenu } from "./garde.js";

export const TITLE_MAX = 120; // au-delà, les moteurs coupent bien avant ; borne dure à l'enregistrement
export const DESCRIPTION_MAX = 320;
export const TITLE_ADVISED = 60; // repères affichés dans l'administration (longueurs à partir desquelles un moteur tronque en général)
export const DESCRIPTION_ADVISED = 160;

const txt = (v) => (typeof v === "string" ? v.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim() : "");

// Applique un remplacement à des métadonnées Next : titre, description, aperçu de partage (Open Graph, Twitter) et indexation
export function applySeo(base, entry) {
  if (!entry) return base;
  const out = { ...base };
  const title = txt(entry.title);
  const description = txt(entry.description);
  if (title) out.title = title;
  if (description) out.description = description;
  if (title || description) {
    const partage = { ...(title ? { title } : {}), ...(description ? { description } : {}) };
    out.openGraph = { ...(base.openGraph ?? {}), ...partage };
    out.twitter = { ...(base.twitter ?? {}), ...partage };
  }
  if (entry.noindex === true) out.robots = { index: false, follow: false };
  return out;
}

// Valide ce que l'administration envoie pour UNE page : { ok, entry } (entry = ce qu'il faut enregistrer, null si rien à garder) ou { ok:false, error }
export function validateSeo(path, input) {
  if (!SEO_PATHS.includes(path)) return { ok: false, error: "Page inconnue." };
  const title = txt(input?.title);
  const description = txt(input?.description);
  if (title.length > TITLE_MAX) return { ok: false, error: `Titre trop long (${TITLE_MAX} caractères au plus).` };
  if (description.length > DESCRIPTION_MAX) return { ok: false, error: `Description trop longue (${DESCRIPTION_MAX} caractères au plus).` };
  const interdits = problemesContenu({ title, description });
  if (interdits.length) return { ok: false, error: `Formulation refusée (fonction désactivée ou promesse que le site s'interdit) : ${interdits.join(", ")}. Reformulez.` };
  const entry = { ...(title ? { title } : {}), ...(description ? { description } : {}), ...(input?.noindex === true ? { noindex: true } : {}) };
  return { ok: true, entry: Object.keys(entry).length ? entry : null };
}

// ---- Base de données (importée à la demande) ----
export async function getSeoOverrides() {
  try {
    const [{ prisma }, { memo, MEMO_TTL }] = await Promise.all([import("../db"), import("../memoCache")]);
    return await memo("seo", MEMO_TTL, async () => {
      const row = await prisma.siteContent.findUnique({ where: { key: "seo" } });
      if (!row?.value) return {};
      try { const v = JSON.parse(row.value); return v && typeof v === "object" ? v : {}; } catch { return {}; }
    }, {});
  } catch {
    return {};
  }
}

// À appeler par chaque page : withSeo("/tarifs", metadonnéesDuCode). Sans remplacement (ou base indisponible), renvoie les métadonnées du code.
export async function withSeo(path, base) {
  const all = await getSeoOverrides();
  return applySeo(base, all[path]);
}
