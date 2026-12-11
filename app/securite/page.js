import { withSeo } from "@/lib/cms/seo";
import Shell from "@/components/v2/Shell";
import { getFooterPage } from "@/lib/footer-pages";
import { siteV2Actif } from "@/lib/sitePreview";
import PageJuridique, { CarteJuridique } from "@/components/site/PageJuridique";

export const dynamic = "force-dynamic";
const metadataCode = { title: "Sécurité et confidentialité — Vercéa", description: "Où sont hébergées vos données, comment elles sont protégées, ce que Vercéa peut et ne peut pas faire avec LinkedIn et avec les assistants IA.", alternates: { canonical: "/securite" } };

export default async function Securite() {
  const page = await getFooterPage("securite");
  if (siteV2Actif()) {
    return (
      <PageJuridique courant="/securite" kicker="Sécurité" titre={page.title}>
        {page.sections.map((s, i) => (
          <CarteJuridique key={i} titre={s.heading}>
            {s.body.split("\n").map((ligne, j) => <p key={j} className="text-[15px] leading-[1.7] text-[#4A3A50]">{ligne}</p>)}
          </CarteJuridique>
        ))}
      </PageJuridique>
    );
  }
  return (
    <Shell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-24">
        <div className={siteV2Actif() ? "" : "entete-centre"}>
<p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F] mb-3">Sécurité</p>
        <h1 className="font-display text-[34px] sm:text-[48px] leading-[1.08] tracking-[-0.02em]">{page.title}</h1>
</div>
        <section className="mt-10 flex flex-col gap-4">
          {page.sections.map((s, i) => (
            <div key={i} className="bg-white border border-[#EFE4E0] rounded-3xl p-6">
              <h2 className="font-semibold text-[17px] mb-2">{s.heading}</h2>
              {s.body.split("\n").map((line, j) => (
                <p key={j} className="text-[15px] leading-relaxed text-[#4A3A50]">{line}</p>
              ))}
            </div>
          ))}
        </section>
      </div>
    </Shell>
  );
}

export async function generateMetadata() {
  return withSeo("/securite", metadataCode);
}
