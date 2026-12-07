import { notFound } from "next/navigation";
import EnConstruction from "@/components/site/EnConstruction";
import { demosOuvert } from "@/lib/siteNouvellesPages";
import { BRAND_NAME } from "@/lib/brand";

export const dynamic = "force-dynamic";
export const metadata = { title: `Démonstrations — ${BRAND_NAME}`, alternates: { canonical: "/demonstrations" } };

export default function Page() {
  if (!demosOuvert()) notFound();
  return <EnConstruction kicker="Démonstrations" titre="Voir une connaissance devenir une prise de parole." lot="lot S6" />;
}
