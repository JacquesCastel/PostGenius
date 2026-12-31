import SiteHeader from "../SiteHeader";
import SiteFooter from "../SiteFooter";
import { chargerOuvertures } from "@/lib/siteNavServer";
import { navEntete, navEnteteVerre, colonnesPied } from "@/lib/siteNav";
import "@fontsource/fraunces/400.css";
import "@fontsource/fraunces/500.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";

// En-tête « verre » (pilule collante, cinq entrées) sur toutes les pages du gabarit ; enteteVerre={false} rend l'ancien en-tête v2.
// Gabarit du nouveau site : fond porcelaine, encre prune, polices Fraunces (titres) et DM Sans (texte), en-tête et pied de page « v2 ».
// Couleurs : porcelaine #FCF8F5, blush #F6E3E0, framboise #C2456F, prune #2E1F33, sauge #DCE9DF, pêche #FCE6D6.
export default async function Shell({ children, mainClassName = "", enteteVerre = true }) {
  const ouvertures = await chargerOuvertures(); // un lien n'apparaît que si sa page est ouverte
  return (
    <div className="min-h-screen flex flex-col bg-[#FCF8F5] text-[#2E1F33] font-body-v2 antialiased">
      <SiteHeader variant="v2" verre={enteteVerre} nav={enteteVerre ? navEnteteVerre(ouvertures) : navEntete(ouvertures)} />
      <main className={`flex-1 w-full page-v2 ${mainClassName}`}>{children}</main>
      <SiteFooter variant="v2" colonnes={colonnesPied(ouvertures)} refonte={Boolean(ouvertures.v2)} />
    </div>
  );
}
