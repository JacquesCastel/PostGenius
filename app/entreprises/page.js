import { notFound } from "next/navigation";
import { entreprisesOuvert } from "@/lib/siteNouvellesPages";
import EntreprisesV3, { metadataEntreprisesV3 } from "@/components/site/EntreprisesV3";

export const dynamic = "force-dynamic";
export const metadata = metadataEntreprisesV3;

export default function Page() {
  if (!entreprisesOuvert()) notFound();
  return <EntreprisesV3 />;
}
