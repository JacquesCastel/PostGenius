import { notFound } from "next/navigation";
import EnConstruction from "@/components/site/EnConstruction";
import { consultantsOuvert } from "@/lib/siteNouvellesPages";
import { BRAND_NAME } from "@/lib/brand";

export const dynamic = "force-dynamic";
export const metadata = { title: `Consultants et experts — ${BRAND_NAME}`, alternates: { canonical: "/consultants-experts" } };

export default function Page() {
  if (!consultantsOuvert()) notFound();
  return <EnConstruction kicker="01 · Expert" titre="Votre expertise mérite d'être entendue." lot="lot S2" />;
}
