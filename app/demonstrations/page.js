import { notFound } from "next/navigation";
import { demosOuvert } from "@/lib/siteNouvellesPages";
import DemonstrationsV3, { metadataDemosV3 } from "@/components/site/DemonstrationsV3";

export const dynamic = "force-dynamic";
export const metadata = metadataDemosV3;

export default function Page() {
  if (!demosOuvert()) notFound();
  return <DemonstrationsV3 />;
}
