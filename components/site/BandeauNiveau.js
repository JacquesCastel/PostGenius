import Link from "next/link";
import { liaisons } from "@/lib/typo";

// Bandeau de la refonte (lot S5) sur les pages Chiffres à vérifier et Contrôle de forme : rappelle de quel niveau de preuve il s'agit.
// Ce sont des mécanismes de contrôle, pas des résultats mesurés ; le contrôle de forme ne mesure pas la pertinence stratégique et ne prédit pas la performance.
export default function BandeauNiveau({ type, avecLienPreuves = false }) {
  const forme = type === "forme";
  return (
    <aside data-testid="bandeau-niveau" className="mt-8 mx-auto max-w-[860px] rounded-3xl bg-[#FCF8F5] border border-[#E8DCD8] px-6 py-5 text-[15px] leading-relaxed text-[#4A3A50]">
      <strong className="block text-[#2E1F33]">{liaisons("Un mécanisme de contrôle, pas un résultat mesuré")}</strong>
      <span className="block mt-1">
        {forme
          ? "Le contrôle de forme mesure la mise en forme d'un texte selon des règles fixes. Il ne mesure pas la pertinence stratégique d'une prise de parole et ne prédit pas sa performance."
          : "Ce contrôle vous signale des chiffres à regarder avant publication. Il vérifie la présence d'un nombre dans vos informations, pas l'exactitude d'un propos."}
        {avecLienPreuves && <> Ce que nous avons mesuré se trouve sur la page <Link href="/preuves#resultats" className="font-semibold text-[#9E3157] underline">Preuves</Link>.</>}
      </span>
    </aside>
  );
}
