import Link from "next/link";
import Shell from "@/components/v2/Shell";

// Gabarit commun des pages juridiques du nouveau site : bandeau de titre, sommaire « Sur cette page / Ailleurs sur le site », cartes de contenu.
// Même rendu que /legal ; chaque page garde son adresse et son texte (éditable en administration).
// Les trois premiers renvoient à la page unique /legal (ancres) ; la clé sert à repérer la page courante.
const LEGAL = [["/legal#mentions", "Mentions légales", "/mentions-legales"], ["/legal#cgu", "Conditions générales d'utilisation", "/cgu"], ["/legal#confidentialite", "Confidentialité", "/confidentialite"]];
const AILLEURS = [["/securite", "Sécurité et données"], ["/privacy-policy", "Privacy policy (English)"]];

const lien = (courant, [href, libelle, cle = href]) => (
  <Link key={href} href={href} aria-current={courant === cle ? "page" : undefined} className={courant === cle ? "font-semibold text-[#7A2342]" : "text-[#9E3157] hover:text-[#7A2342]"}>{libelle}</Link>
);

export default function PageJuridique({ courant, kicker = "Informations légales", titre, sousTitre, lang, children }) {
  return (
    <Shell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-24">
        <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F] mb-3">{kicker}</p>
        <h1 className="font-display text-[34px] sm:text-[48px] leading-[1.08] tracking-[-0.02em] max-w-[860px]">{titre}</h1>
        {sousTitre}
        <div className="mt-10 flex flex-wrap gap-10 items-start">
          <nav aria-label="Sommaire" className="flex-[0_0_240px] md:sticky md:top-6 bg-white border border-[#EFE4E0] rounded-3xl p-5 flex flex-col gap-2 text-[15px]">
            <strong className="text-xs uppercase tracking-[0.08em] text-[#6B5A70]">Sur cette page</strong>
            {LEGAL.map((l) => lien(courant, l))}
            <strong className="text-xs uppercase tracking-[0.08em] text-[#6B5A70] mt-3">Ailleurs sur le site</strong>
            {AILLEURS.map((l) => lien(courant, l))}
          </nav>
          <div className="flex-[1_1_520px] min-w-0 flex flex-col gap-5" lang={lang}>{children}</div>
        </div>
      </div>
    </Shell>
  );
}

export const CarteJuridique = ({ titre, children }) => (
  <div className="bg-white border border-[#EFE4E0] rounded-3xl p-6">
    <h2 className="font-semibold text-[17px] mb-2">{titre}</h2>
    {children}
  </div>
);
