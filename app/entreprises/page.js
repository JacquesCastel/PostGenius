import { withSeo } from "@/lib/cms/seo";
import { notFound } from "next/navigation";
import { entreprisesOuvert } from "@/lib/siteNouvellesPages";
import EntreprisesV3, { metadataEntreprisesV3 } from "@/components/site/EntreprisesV3";

export const dynamic = "force-dynamic";
const metadataCode = metadataEntreprisesV3;

export default function Page() {
  if (!entreprisesOuvert()) notFound();
  return <EntreprisesV3 />;
}

export async function generateMetadata() {
  return withSeo("/entreprises", metadataCode);
}
