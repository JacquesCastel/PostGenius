import { withSeo } from "@/lib/cms/seo";
import { notFound } from "next/navigation";
import { demosOuvert } from "@/lib/siteNouvellesPages";
import DemonstrationsV3, { metadataDemosV3 } from "@/components/site/DemonstrationsV3";

export const dynamic = "force-dynamic";
const metadataCode = metadataDemosV3;

export default function Page() {
  if (!demosOuvert()) notFound();
  return <DemonstrationsV3 />;
}

export async function generateMetadata() {
  return withSeo("/demonstrations", metadataCode);
}
