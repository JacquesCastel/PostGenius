// Illustration principale de l'accueil : la connaissance devient communication.
// Matière première → capital éditorial → ce qui en naît. Décorative (les mots sont du vrai texte) ; aucune capture ni donnée réelle.
const MATIERES = ["Une étude", "Une expérience", "Une conviction", "Un savoir-faire"];
const CAPITAL = [
  ["Connaissances", "ce que vous savez, documenté"],
  ["Identité éditoriale", "votre voix, vos mots, vos partis pris"],
  ["Intentions", "à qui vous parlez, et pourquoi"],
];
const APPLICATIONS = ["Un angle éditorial", "Une campagne", "Une prise de parole"];

// Connecteurs (grand écran) : quatre filets convergent vers le capital, trois filets en repartent. Les ordonnées suivent les rangées égales des colonnes.
const ys = (n) => Array.from({ length: n }, (_, i) => ((i + 0.5) / n) * 100);
function Faisceau({ n, sens }) {
  const traces = ys(n).map((y) => (sens === "converge" ? `M0 ${y} C 32 ${y}, 32 50, 64 50` : `M0 50 C 32 50, 32 ${y}, 64 ${y}`));
  return (
    <svg aria-hidden viewBox="0 0 64 100" preserveAspectRatio="none" className="hidden lg:block w-16 h-[348px]">
      {traces.map((d, i) => <path key={i} d={d} fill="none" stroke="#C2456F" strokeOpacity="0.55" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />)}
    </svg>
  );
}

const Fleche = () => <div aria-hidden className="lg:hidden flex justify-center py-3 text-[#C2456F] text-2xl leading-none">↓</div>;

export default function CapitalIllustration() {
  return (
    <figure className="mt-14" data-testid="accueil-illustration" aria-label="De la connaissance à la prise de parole : une étude, une expérience, une conviction ou un savoir-faire forment un capital éditorial, d'où naissent un angle, une campagne, une prise de parole.">
      <div className="lg:grid lg:grid-cols-[1fr_auto_1.2fr_auto_1fr] lg:items-stretch">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#6B5A70] mb-4">La matière première</p>
          <ul className="grid lg:grid-rows-4 gap-3 lg:gap-0 lg:h-[348px]">
            {MATIERES.map((m) => (
              <li key={m} className="flex items-center"><span className="font-display text-[22px] sm:text-[24px] leading-tight text-[#2E1F33] border-b border-[#E8DCD8] pb-1.5 w-full">{m}</span></li>
            ))}
          </ul>
        </div>
        <Fleche />
        <div className="lg:pt-[34px]"><Faisceau n={4} sens="converge" /></div>
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#C2456F] mb-4">Votre capital éditorial</p>
          <div className="rounded-[28px] bg-[#2E1F33] text-[#FCF8F5] p-7 sm:p-8 lg:h-[348px] flex flex-col justify-between gap-6 shadow-[0_24px_50px_rgba(46,31,51,0.18)]">
            {CAPITAL.map(([t, d], i) => (
              <div key={t} className={i ? "border-t border-white/15 pt-5" : ""}>
                <p className="font-display text-[26px] sm:text-[28px] leading-none">{t}</p>
                <p className="text-sm text-[#E6D9E0] mt-2">{d}</p>
              </div>
            ))}
          </div>
        </div>
        <Fleche />
        <div className="lg:pt-[34px]"><Faisceau n={3} sens="diverge" /></div>
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#6B5A70] mb-4">Ce qui en naît</p>
          <ul className="grid lg:grid-rows-3 gap-3 lg:gap-0 lg:h-[348px]">
            {APPLICATIONS.map((m) => (
              <li key={m} className="flex items-center"><span className="font-display italic text-[22px] sm:text-[24px] leading-tight text-[#9E3157] border-b border-[#E8DCD8] pb-1.5 w-full">{m}</span></li>
            ))}
          </ul>
        </div>
      </div>
      <figcaption className="mt-6 text-[13px] text-[#6B5A70]">Illustration : le principe de travail de Vercéa, schématisé.</figcaption>
    </figure>
  );
}
