import { connection } from "next/server";
import { permanentRedirect } from "next/navigation";
import { cibleRedirection } from "./redirections.js";
import { pagesOuvertes } from "./siteNav.js";
import { getFooterPage } from "./footer-pages.js";
import { ouvert } from "./sitePreview.js";

// Lit l'état d'ouverture des pages (variables du serveur ; les textes légaux seulement si SITE_LEGAL=1 ou si le nouveau site est actif, avec le cache habituel).
// `connection()` rend la page dynamique : sans lui, une page sans autre donnée dynamique serait figée au build avec les interrupteurs de ce moment-là.
export async function chargerOuvertures() {
  await connection();
  let legalTextes = [];
  if (ouvert(process.env, "SITE_LEGAL")) {
    try {
      const pages = await Promise.all(["mentions-legales", "cgu", "confidentialite"].map((k) => getFooterPage(k)));
      legalTextes = pages.flatMap((p) => p.sections.flatMap((s) => [s.heading, s.body]));
    } catch {
      legalTextes = ["[À COMPLÉTER : lecture impossible]"]; // en cas de doute, le lien n'apparaît pas
    }
  }
  return pagesOuvertes({ legalTextes });
}

// Redirection permanente (308) d'une ancienne page vers la nouvelle, si les conditions de lib/redirections.js sont réunies.
export async function redirigerSiNecessaire(chemin) {
  const cible = cibleRedirection(chemin, await chargerOuvertures());
  if (cible) permanentRedirect(cible);
}
