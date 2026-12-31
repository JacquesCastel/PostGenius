// Haut de page des trois univers (Expert, Agence, Entreprise) : texte à gauche, carte de verre posée sur deux documents décoratifs à droite.
// Même composition que l'accueil. Serveur seulement, sans script ; l'exemple de la carte est fictif et annoncé comme tel.
export const FOC = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E1F33]";

export function Visuel({ arriere, avant, entete, children, testid }) {
  return (
    <div className="relative pt-14 pb-5 min-[860px]:pt-16" data-testid={testid}>
      <div aria-hidden="true" className="absolute left-0 top-0 w-[60%] h-[90%] -rotate-[5deg] rounded-[18px] bg-[#2E1F33] px-5 pt-3 text-[13px] font-semibold uppercase tracking-[0.08em] text-[#FCF8F5]">{arriere}</div>
      <div aria-hidden="true" className="absolute right-0 top-2 w-[46%] h-[82%] rotate-[5deg] rounded-[18px] bg-[#C2456F] px-5 pt-3 text-right text-[13px] font-semibold uppercase tracking-[0.08em] text-white">{avant}</div>
      <div className="glass relative rounded-[24px] p-5 sm:p-6">
        <div className="flex justify-between items-center gap-3 mb-4">
          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#4A3A50]">{entete}</span>
          <span className="text-xs font-semibold bg-[#F6E3E0] text-[#7A2342] px-3 py-1 rounded-full">Exemple fictif</span>
        </div>
        {children}
      </div>
    </div>
  );
}

// Ligne d'état d'une carte : pastille de couleur + libellé (tons : ok, attente, neutre)
const TONS = { ok: "bg-[#E4F1E8] text-[#1C4A30]", attente: "bg-[#FFF0DC] text-[#6B3500]", neutre: "bg-[#F6E3E0] text-[#7A2342]" };
export function Ligne({ titre, etat, ton = "neutre" }) {
  return (
    <li className="flex items-center justify-between gap-3 bg-white/70 rounded-2xl px-4 py-3 list-none" style={{ maxWidth: "none" }}>
      <span className="text-[15px] font-medium text-[#2E1F33]">{titre}</span>
      <span className={`shrink-0 text-xs font-semibold px-3 py-1 rounded-full ${TONS[ton]}`}>{etat}</span>
    </li>
  );
}

export default function HeroPourQui({ kicker, titre, intro, aside, boutons, note, visuel, testid }) {
  return (
    <section className="pt-10 sm:pt-16 pb-16 sm:pb-24" data-testid={testid}>
      <div className="grid gap-12 min-[860px]:grid-cols-2 min-[860px]:items-center">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-[#C2456F]">{kicker}</p>
          <h1 className="font-display text-[clamp(36px,4.2vw,58px)] leading-[1.05] tracking-[-0.025em] mt-5">{titre}</h1>
          <div className="mt-6 text-[19px] sm:text-[21px] leading-[1.55] text-[#4A3A50] max-w-[540px] space-y-4">{intro}</div>
          {aside && <p className="mt-6 text-[15px] text-[#4A3A50] max-w-[540px]">{aside}</p>}
          {boutons && <div className="mt-6 flex flex-wrap gap-3.5">{boutons}</div>}
          {note && <p className="mt-4 text-[15px] text-[#4A3A50]">{note}</p>}
        </div>
        {visuel}
      </div>
    </section>
  );
}
