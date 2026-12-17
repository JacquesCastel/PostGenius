import { withSeo } from "@/lib/cms/seo";
import { notFound } from "next/navigation";
import Link from "next/link";
import Shell from "@/components/v2/Shell";
import SousNavProduit from "@/components/v2/SousNavProduit";
import { BRAND_NAME } from "@/lib/brand";
import { produitOuvert } from "@/lib/siteProduit";
import { liaisons, liaisonsEm } from "@/lib/typo";
import { REPONSE_FORMATS, FORMATS, LIMITES_FORMATS, FAQ_FORMATS } from "@/lib/produitFormats";

export const dynamic = "force-dynamic";

// Page qui répond à une question précise : images, carrousels et vidéos dans les posts. Contenu : lib/produitFormats.js (faits vérifiés).
const metadataCode = {
  title: `Images, carrousels et vidéos dans vos posts LinkedIn — ${BRAND_NAME}`,
  description: "Images générées par IA, carrousels en document PDF, plan de tournage et téléprompteur pour la vidéo : ce que fait Vercéa, et ses limites.",
  alternates: { canonical: "/produit/formats" },
};

const H2 = "font-display text-[30px] sm:text-[36px] leading-[1.12] tracking-[-0.015em]";
const KICK = "text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F]";
const Carte = ({ children, className = "" }) => <div className={`bg-white border border-[#EFE4E0] rounded-3xl p-6 ${className}`}>{children}</div>;
const P = ({ children, className = "" }) => <p className={`text-[16px] leading-relaxed text-[#4A3A50] ${className}`}>{children}</p>;

export default function FormatsPage() {
  if (!produitOuvert()) notFound();
  const titre = liaisonsEm("Images, carrousels et vidéos :", "des posts qui ne sont pas que du texte.");
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_FORMATS.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })),
  };
  return (
    <Shell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-24">
        <div className="entete-centre">
          <SousNavProduit courante="/produit/formats" />
          <h1 className="font-display text-[38px] sm:text-[54px] leading-[1.06] tracking-[-0.02em]">{titre[0]}<em className="text-[#C2456F]">{titre[1]}</em></h1>
          <p className="text-[19px] sm:text-xl leading-relaxed text-[#4A3A50] mt-6" data-testid="formats-reponse">{REPONSE_FORMATS}</p>
        </div>

        <section className="mt-14">
          <p className={KICK}>Trois formats</p>
          <h2 className={`${H2} mt-2 mb-5`}>{liaisons("Ce que vous pouvez joindre à un post")}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {FORMATS.map(([t, pts]) => (
              <Carte key={t}>
                <h3 className="font-semibold text-lg mb-3">{t}</h3>
                <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[15px] leading-relaxed text-[#4A3A50]">{pts.map((p) => <li key={p}>{p}</li>)}</ul>
              </Carte>
            ))}
          </div>
        </section>

        <section className="mt-14" data-testid="formats-limites">
          <p className={KICK}>Ce qu'il faut savoir</p>
          <h2 className={`${H2} mt-2 mb-5`}>{liaisons("Les limites, dites clairement")}</h2>
          <Carte>
            <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[16px] leading-relaxed text-[#4A3A50]">
              {LIMITES_FORMATS.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </Carte>
        </section>

        <section className="mt-14" data-testid="formats-faq">
          <p className={KICK}>Questions fréquentes</p>
          <h2 className={`${H2} mt-2 mb-5`}>{liaisons("Ce que l'on nous demande")}</h2>
          <div className="flex flex-col gap-4">
            {FAQ_FORMATS.map(([q, r]) => <Carte key={q}><h3 className="font-semibold text-[17px] mb-2">{q}</h3><P>{r}</P></Carte>)}
          </div>
        </section>

        <section className="mt-14 text-center">
          <p className="text-[14px] text-[#6B5A70]">Pour aller plus loin : <Link href="/produit/methode" className="font-semibold text-[#9E3157] underline">comment l&apos;outil fonctionne</Link>, <Link href="/produit/fiabilite" className="font-semibold text-[#9E3157] underline">la fiabilité</Link>, <Link href="/fonctionnalites" className="font-semibold text-[#9E3157] underline">toutes les fonctionnalités</Link>.</p>
        </section>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq).replace(/</g, "\\u003c") }} />
    </Shell>
  );
}

export async function generateMetadata() {
  return withSeo("/produit/formats", metadataCode);
}
