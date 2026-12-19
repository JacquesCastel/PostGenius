// Lu à chaque requête : sans cela, l'adresse du plan du site serait figée avec la valeur d'APP_URL du moment du build.
export const dynamic = "force-dynamic";

// Pages publiques indexables ; l'application, l'API et les pages à lien secret restent hors des moteurs de recherche
import { previewActif } from "@/lib/sitePreview";

export default function robots() {
  const SITE = (process.env.APP_URL || "https://vercea.app").replace(/\/$/, "");
  // Prévisualisation de la refonte : rien ne doit être indexé
  if (previewActif()) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/app", "/api/", "/valider/", "/relecture/", "/rapport/", "/reset-password"] }],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
