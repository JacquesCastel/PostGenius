import { withSeo } from "@/lib/cms/seo";
import { notFound } from "next/navigation";
import Link from "next/link";
import Shell from "@/components/v2/Shell";
import SousNavProduit from "@/components/v2/SousNavProduit";
import { BRAND_NAME } from "@/lib/brand";
import { produitOuvert } from "@/lib/siteProduit";
import { liaisons, liaisonsEm } from "@/lib/typo";
import { GROUPES, offreDe } from "@/lib/produitFonctionnalites";

export const dynamic = "force-dynamic";

// Liste complète des fonctionnalités, par pôle. Contenu et offres : lib/produitFonctionnalites.js (offres lues dans lib/planFeatures.js).
const metadataCode = {
  title: `Toutes les fonctionnalités — ${BRAND_NAME}`,
  description: "Connaissance, orientation éditoriale, conception, production (texte, images, carrousels, vidéos), contrôle, publication, équipe et assistants IA : tout ce que fait Vercéa, avec l'offre qui l'inclut.",
  alternates: { canonical: "/produit/fonctionnalites" },
};

const H2 = "font-display text-[28px] sm:text-[34px] leading-[1.12] tracking-[-0.015em]";
const KICK = "text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F]";

export default function FonctionnalitesPage() {
  if (!produitOuvert()) notFound();
  const titre = liaisonsEm("Tout ce que fait Vercéa,", "pôle par pôle.");
  return (
    <Shell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-24" data-testid="fonctionnalites-page">
        <div className="entete-centre">
          <SousNavProduit courante="/produit/fonctionnalites" />
          <h1 className="font-display text-[38px] sm:text-[54px] leading-[1.06] tracking-[-0.02em]">{titre[0]}<em className="text-[#C2456F]">{titre[1]}</em></h1>
          <p className="text-[19px] sm:text-xl leading-relaxed text-[#4A3A50] mt-6" data-testid="fonctionnalites-reponse">
            De vos sources à la publication : la base de connaissances, la rédaction, les images, les carrousels, les vidéos, les contrôles, la programmation, le travail en équipe. Quand une fonction n&apos;est pas dans toutes les offres, l&apos;offre qui l&apos;inclut est indiquée.
          </p>
        </div>

        <nav aria-label="Pôles" className="mt-8 flex flex-wrap justify-center gap-2 text-[14px] font-semibold">
          {GROUPES.map((g) => <a key={g.id} href={`#${g.id}`} className="px-4 py-2 rounded-full bg-white border border-[#EFE4E0] text-[#6B5A70] hover:border-[#C2456F] hover:text-[#9E3157]">{g.titre}</a>)}
        </nav>

        {GROUPES.map((g, i) => (
          <section key={g.id} id={g.id} className="mt-14 scroll-mt-24" data-testid={`fonctionnalites-${g.id}`}>
            <p className={KICK}>{String(i + 1).padStart(2, "0")}</p>
            <h2 className={`${H2} mt-2`}>{liaisons(g.titre)}</h2>
            <p className="text-[16px] leading-relaxed text-[#4A3A50] mt-2 mb-5">{g.intro}</p>
            <ul className="grid gap-3 md:grid-cols-2 list-none p-0">
              {g.items.map(([texte, ligne]) => {
                const offre = offreDe(ligne);
                return (
                  <li key={texte} className="bg-white border border-[#EFE4E0] rounded-2xl px-5 py-4 text-[15px] leading-relaxed text-[#4A3A50]" style={{ maxWidth: "none" }}>
                    {texte}
                    {offre && <span className="inline-block ml-2 align-middle text-[11px] font-semibold bg-[#F6E3E0] text-[#7A2342] px-2.5 py-0.5 rounded-full">{offre}</span>}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        <section className="mt-14 text-center">
          <p className="text-[14px] text-[#6B5A70]">Pour aller plus loin : <Link href="/produit/methode" className="font-semibold text-[#9E3157] underline">comment l&apos;outil fonctionne</Link>, <Link href="/produit/formats" className="font-semibold text-[#9E3157] underline">images, carrousels et vidéos</Link>, <Link href="/produit/fiabilite" className="font-semibold text-[#9E3157] underline">la fiabilité</Link>, <Link href="/tarifs" className="font-semibold text-[#9E3157] underline">les tarifs</Link>.</p>
        </section>
      </div>
    </Shell>
  );
}

export async function generateMetadata() {
  return withSeo("/produit/fonctionnalites", metadataCode);
}
