import SiteFooter from "@/components/SiteFooter";
import { chargerOuvertures } from "@/lib/siteNavServer";
import { colonnesPied } from "@/lib/siteNav";

// Pied de page du nouveau site pour les anciennes pages qui ne passent pas par le gabarit Shell : mêmes colonnes que partout ailleurs.
export default async function PiedDePage() {
  const ouvertures = await chargerOuvertures();
  return <SiteFooter variant="v2" colonnes={colonnesPied(ouvertures)} refonte={Boolean(ouvertures.v2)} />;
}
