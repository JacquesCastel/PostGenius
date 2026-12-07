import { notFound } from "next/navigation";
import EnConstruction from "@/components/site/EnConstruction";
import { entreprisesOuvert } from "@/lib/siteNouvellesPages";
import { BRAND_NAME } from "@/lib/brand";

export const dynamic = "force-dynamic";
export const metadata = { title: `Entreprises — ${BRAND_NAME}`, alternates: { canonical: "/entreprises" } };

export default function Page() {
  if (!entreprisesOuvert()) notFound();
  return <EnConstruction kicker="03 · Entreprise" titre="Faites parler les savoir-faire de votre organisation." lot="lot S7" />;
}
