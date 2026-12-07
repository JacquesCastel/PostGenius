import Shell from "@/components/v2/Shell";

// Gabarit provisoire des pages de la refonte pas encore rédigées (lots S2, S6, S7). Visible UNIQUEMENT en prévisualisation ou avec SITE_V2=1 ;
// sinon la page répond 404. Aucun texte commercial ici : le contenu arrive avec son lot.
export default function EnConstruction({ kicker, titre, lot }) {
  return (
    <Shell>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 pt-10 pb-28">
        <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F]">{kicker}</p>
        <h1 className="font-display text-[38px] sm:text-[52px] leading-[1.08] tracking-[-0.02em] mt-3">{titre}</h1>
        <p className="mt-6 inline-block bg-[#FCE6D6] text-[#6E2E0E] text-sm font-semibold px-4 py-2 rounded-full" data-testid="en-construction">Page en cours de rédaction ({lot}), visible en prévisualisation seulement.</p>
      </div>
    </Shell>
  );
}
