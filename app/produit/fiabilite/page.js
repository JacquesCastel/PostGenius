import { withSeo } from "@/lib/cms/seo";
import { notFound } from "next/navigation";
import Link from "next/link";
import Shell from "@/components/v2/Shell";
import SousNavProduit from "@/components/v2/SousNavProduit";
import { BRAND_NAME } from "@/lib/brand";
import { produitOuvert } from "@/lib/siteProduit";
import { liaisons, liaisonsEm } from "@/lib/typo";
import { REPONSE_FIABILITE, ETAPES_FIABILITE, LIMITES_FIABILITE, FAQ_FIABILITE } from "@/lib/produitFiabilite";

export const dynamic = "force-dynamic";

// Page qui répond à une question précise : peut-on se fier à un post écrit avec l'IA ? Contenu : lib/produitFiabilite.js (faits vérifiés).
const metadataCode = {
  title: `Peut-on se fier à un post écrit avec l'IA ? — ${BRAND_NAME}`,
  description: "Ce que Vercéa vérifie avant publication, ce que fait l'IA, ce qui reste à votre relecture, et ce que l'outil ne fait pas.",
  alternates: { canonical: "/produit/fiabilite" },
};

const H2 = "font-display text-[30px] sm:text-[36px] leading-[1.12] tracking-[-0.015em]";
const KICK = "text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F]";
const Carte = ({ children, className = "" }) => <div className={`bg-white border border-[#EFE4E0] rounded-3xl p-6 ${className}`}>{children}</div>;
const P = ({ children, className = "" }) => <p className={`text-[16px] leading-relaxed text-[#4A3A50] ${className}`}>{children}</p>;

export default function FiabilitePage() {
  if (!produitOuvert()) notFound();
  const titre = liaisonsEm("Peut-on se fier à un post", "écrit avec l'IA ?");
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_FIABILITE.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })),
  };
  return (
    <Shell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-24">
        <div className="entete-centre">
          <SousNavProduit courante="/produit/fiabilite" />
          <h1 className="font-display text-[38px] sm:text-[54px] leading-[1.06] tracking-[-0.02em]">{titre[0]}<em className="text-[#C2456F]">{titre[1]}</em></h1>
          <p className="text-[19px] sm:text-xl leading-relaxed text-[#4A3A50] mt-6" data-testid="fiabilite-reponse">{REPONSE_FIABILITE}</p>
        </div>

        <section className="mt-14">
          <p className={KICK}>Les quatre protections</p>
          <h2 className={`${H2} mt-2 mb-5`}>{liaisons("Du premier document à la publication")}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {ETAPES_FIABILITE.map(([t, d], i) => (
              <Carte key={t}>
                <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-[#F6E3E0] text-[#7A2342]">Protection {i + 1}</span>
                <h3 className="font-semibold text-lg mt-3 mb-2">{t}</h3>
                <P>{d}</P>
              </Carte>
            ))}
          </div>
        </section>

        <section className="mt-14" data-testid="fiabilite-limites">
          <p className={KICK}>Nos limites</p>
          <h2 className={`${H2} mt-2 mb-5`}>{liaisons("Ce que Vercéa ne fait pas")}</h2>
          <Carte>
            <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[16px] leading-relaxed text-[#4A3A50]">
              {LIMITES_FIABILITE.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </Carte>
        </section>

        <section className="mt-14" data-testid="fiabilite-faq">
          <p className={KICK}>Questions fréquentes</p>
          <h2 className={`${H2} mt-2 mb-5`}>{liaisons("Ce que l'on nous demande")}</h2>
          <div className="flex flex-col gap-4">
            {FAQ_FIABILITE.map(([q, r]) => <Carte key={q}><h3 className="font-semibold text-[17px] mb-2">{q}</h3><P>{r}</P></Carte>)}
          </div>
        </section>

        <section className="mt-14 text-center">
          <p className="text-[14px] text-[#6B5A70]">Pour aller plus loin : <Link href="/produit/methode" className="font-semibold text-[#9E3157] underline">comment l&apos;outil fonctionne</Link>, <Link href="/produit/verification" className="font-semibold text-[#9E3157] underline">les chiffres à vérifier</Link>, <Link href="/securite" className="font-semibold text-[#9E3157] underline">sécurité et confidentialité</Link>.</p>
        </section>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq).replace(/</g, "\\u003c") }} />
    </Shell>
  );
}

export async function generateMetadata() {
  return withSeo("/produit/fiabilite", metadataCode);
}
