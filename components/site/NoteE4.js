import { E4, NOM_DU_TEST } from "@/lib/e4Page";
// Note explicative datée sur le test E4 (7 décembre 2026). Elle s'ajoute au compte rendu sans le modifier : le texte historique de la page est conservé tel quel.
// Chiffres : compte rendu E4, tableaux des résultats (première lecture) et de l'analyse de sensibilité (seconde lecture) ; éléments contrôlables relevés : B 64, C 33, D 57.
export const DATE_NOTE_E4 = "7 décembre 2026";

export default function NoteE4() {
  return (
    <aside id="note-2026-12-07" data-testid="note-e4-datee" className="mt-8 rounded-3xl border-2 border-[#C2456F] bg-[#FCF8F5] p-6 sm:p-8 max-w-[860px]" aria-labelledby="note-e4-titre">
      <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F]">Note explicative · {DATE_NOTE_E4}</p>
      <h2 id="note-e4-titre" className="font-display text-[24px] sm:text-[28px] leading-[1.15] mt-2">À quoi l&apos;écart observé est-il associé ?</h2>
      <p className="text-[16px] leading-[1.7] text-[#4A3A50] mt-3">Cette note s&apos;ajoute au compte rendu du {E4.date}. Le texte de la page, le protocole et les résultats publiés restent inchangés.</p>
      <div className="overflow-x-auto mt-4">
        <table className="w-full text-[15px] min-w-[460px] border-collapse">
          <thead><tr className="text-left border-b border-[#E8DCD8]"><th className="py-2 pr-4 font-semibold">Éléments inventés ou déformés par post</th><th className="py-2 pr-4 font-semibold">Première lecture</th><th className="py-2 font-semibold">Seconde lecture*</th></tr></thead>
          <tbody>
            <tr className="border-b border-[#F1E8E4]"><td className="py-2 pr-4">C · moteur historique de Vercéa (alors {NOM_DU_TEST})</td><td className="py-2 pr-4">0,3</td><td className="py-2">0,1</td></tr>
            <tr><td className="py-2 pr-4">D · même modèle d&apos;Anthropic, appelé directement, sans le moteur</td><td className="py-2 pr-4">2,4</td><td className="py-2">1,9</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-[13px] text-[#6B5A70] mt-2">* Sans les chiffres d&apos;exemple et de conseil : analyse de sensibilité publiée avec le compte rendu, qui n&apos;est pas une correction.</p>
      <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[16px] leading-[1.65] text-[#4A3A50] mt-5">
        <li>La comparaison C / D se fait à modèle constant : l&apos;écart y est associé à l&apos;environnement de génération historique. Le test ne permet pas d&apos;isoler l&apos;effet de l&apos;invite de celui des autres composantes de ce moteur.</li>
        <li><strong>Précision sur la phrase « du même modèle seul (33 contre 64) » (rubrique « Ce qui ne nous avantage pas »).</strong> Le chiffre 64 est le nombre d&apos;éléments contrôlables relevés pour la condition B, un modèle d&apos;OpenAI : ce n&apos;est pas le même modèle que celui du moteur historique, qui est un modèle d&apos;Anthropic. À modèle constant, la comparaison est C (33 éléments contrôlables) contre D (57). La conclusion de la phrase demeure : moins d&apos;éléments non supportés vient en partie de textes moins chiffrés.</li>
        <li>Ces résultats concernent dix sujets fictifs, une génération par cas et un seul classeur ; ils ne se généralisent pas.</li>
        <li>E4 porte sur le moteur historique, dans les conditions de novembre 2026 : il ne mesure pas l&apos;efficacité du contrôle des chiffres actuel.</li>
      </ul>
    </aside>
  );
}
