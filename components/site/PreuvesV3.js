// Page Preuves de la refonte (lot S5) : les mêmes preuves (test E4 intégral, empreintes, limites), rangées en quatre niveaux distincts. Servie par /preuves quand le nouveau site est actif ; sinon la page d'avant reste servie.
import Acc from "@/components/site/Accroche";
import Link from "next/link";
import Shell from "@/components/v2/Shell";
import { BRAND_NAME } from "@/lib/brand";
import { E4, NOM_DU_TEST } from "@/lib/e4Page";
import { liaisons, liaisonsEm } from "@/lib/typo";
import * as C from "@/lib/produitMethode";
import { articleCorrectionPublie } from "@/lib/articleCorrection";

export const metadataPreuvesV3 = {
  title: `Preuves — ${BRAND_NAME}`,
  description: "La confiance se construit sur des preuves : protocole figé avant, textes publiés en entier, limites écrites.",
  alternates: { canonical: "/preuves" },
};

const MANIERES = [
  ["Figé avant", "Le protocole est publié avec une empreinte et une date, avant la première génération."],
  ["Publié en entier", "Tous les textes, toutes les grilles de classement. Une génération par cas, aucune sélection."],
  ["Limites écrites", "Chaque résultat dit ce qu'il ne permet pas de conclure, et qui l'a classé."],
  ["Le défavorable aussi", "Ce qui ne nous avantage pas est publié au même niveau que le reste."],
];

const NIVEAUX = [
  ["Résultats expérimentaux disponibles", "Mesurés selon un protocole figé avant le test, publiés en entier.", "resultats", ["#DCE9DF", "#1F4030", "1px solid transparent"]],
  ["Mécanismes de contrôle existants", "Des contrôles de l'outil, pas des résultats.", "controles", ["#FFFFFF", "#2E1F33", "1px solid #EFE4E0"]],
  ["Corrections publiées", "Ce qui a été corrigé ou nuancé, daté.", "corrections", ["#FFFFFF", "#2E1F33", "1px solid #EFE4E0"]],
  ["Expériences à venir", "Pas des résultats : annoncées seulement une fois figées.", "a-venir", ["transparent", "#6B5A70", "1.5px dashed #CDBFC4"]],
];

const CONTROLES = [
  ["Chiffres à vérifier", "Les chiffres du texte sont comparés à vos informations et les écarts détectés sont signalés. Il ne dit pas qu'un chiffre est faux, ne vérifie pas les faits et ne remplace pas votre relecture.", "/produit/verification", "Ce que le contrôle fait et ne fait pas", null],
  ["Contrôle de forme", "Une note sur 100, sept critères à règles fixes. Elle note la mise en forme : ni la pertinence stratégique, ni les vues à venir.", "/scoring", "Les sept critères", null],
  ["Relecture indépendante", "Un second regard sur le texte, avec les gestes Confirmer, Modifier, Reformuler, Retirer.", "/produit/methode", "Qui fait quoi, à chaque étape", C.ETAT_TEST],
];

export default async function PreuvesV3() {
  const correction = await articleCorrectionPublie();
  const titre = liaisonsEm("La confiance se construit", "sur des preuves.");
  const moyenneC = E4.conditions.find((c) => c.notre).moyenne, moyenneB = E4.conditions[1].moyenne;
  return (
    <Shell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-24" data-testid="preuves-v3">
        <div>
<p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F]">Preuves</p>
        <h1 className="font-display text-[40px] sm:text-[56px] leading-[1.06] tracking-[-0.02em] mt-3">
          {titre[0]}<em className="text-[#C2456F]">{titre[1]}</em>
        </h1>
        <p className="text-[19px] sm:text-xl leading-relaxed text-[#4A3A50] mt-6 max-w-[760px]"><Acc>
          Une preuve, ici, c'est un protocole publié avant le test, des textes complets et des limites écrites. Vous pouvez la vérifier sans nous croire sur parole. Elle porte sur ce que fait l'outil de vos informations.
        </Acc></p>
</div>

        <section className="mt-12" data-testid="preuves-niveaux">
          <h2 className="font-display text-[28px] sm:text-[32px] tracking-[-0.01em] mb-3">{liaisons("Quatre niveaux, qu'il ne faut pas confondre")}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {NIVEAUX.map(([nom, texte, ancre, ton]) => (
              <a key={nom} href={`#${ancre}`} className="carte-centree rounded-3xl p-5 no-underline text-[#2E1F33] hover:shadow-md transition-shadow" style={{ background: ton[0], border: ton[2] }}>
                <strong className="block text-[16px]" style={{ color: ton[1] }}>{nom}</strong>
                <span className="block text-[14px] leading-relaxed mt-2">{texte}</span>
              </a>
            ))}
          </div>
        </section>

        <h2 className="font-display text-[28px] sm:text-[32px] tracking-[-0.01em] mt-14 mb-5">{liaisons("Notre manière de prouver")}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MANIERES.map(([titre, texte], i) => (
            <div key={titre} className="carte-centree bg-white border border-[#EFE4E0] rounded-3xl p-6">
              <div className="w-10 h-10 rounded-full flex items-center justify-center font-display text-xl" style={{ background: i === 3 ? "#FCE6D6" : "#F6E3E0", color: i === 3 ? "#8A3B12" : "#7A2342" }}>{i + 1}</div>
              <h3 className="text-[17px] font-semibold mt-3.5 mb-1.5">{liaisons(titre)}</h3>
              <p className="text-sm leading-relaxed text-[#4A3A50]">{texte}</p>
            </div>
          ))}
        </div>

        <h2 className="font-display text-[28px] sm:text-[32px] tracking-[-0.01em] mt-16 mb-3">{liaisons("Résultats expérimentaux disponibles")}</h2>
        <p className="text-[16px] leading-relaxed text-[#4A3A50] mb-5 max-w-[760px]">Ce qui a été mesuré, selon un protocole figé avant les premières générations. C&apos;est le seul niveau qui constitue un résultat.</p>
        <div id="resultats" data-niveau="resultats" className="bg-white border border-[#EFE4E0] rounded-[32px] p-6 sm:p-10">
          <div className="flex flex-wrap gap-3 items-center">
            <span className="text-xs font-semibold bg-[#F6E3E0] text-[#7A2342] px-3 py-1 rounded-full">Invention de faits · test E4</span>
            <span className="text-[13px] text-[#6B5A70]">Résultats du {E4.date}</span>
          </div>
          <h3 className="font-display text-[26px] sm:text-[32px] leading-[1.15] mt-4 mb-2.5">{liaisons("Une IA qui écrit votre post LinkedIn invente-t-elle des faits ?")}</h3>
          <p className="text-[17px] leading-[1.7] text-[#4A3A50] mb-4">
            Nous avons relevé, dans {E4.nbTextes} textes, tout fait contrôlable : chiffres, dates, noms propres, études et sources citées, citations. Dans notre test, un modèle généraliste a inventé ou déformé {moyenneB} éléments par post même avec les faits fournis ; le moteur historique de {BRAND_NAME}, {moyenneC}, dans les conditions précises de ce test ({E4.date}). Dix sujets fictifs, un seul classeur. Ce résultat porte sur ce moteur historique : il ne mesure pas l&apos;efficacité du contrôle des chiffres actuel. Le test a été réalisé sous l&apos;ancien nom du produit, {NOM_DU_TEST}.
          </p>
          <div className="bg-[#FCF8F5] rounded-[20px] p-5 sm:px-6 flex flex-col gap-3.5">
            <div className="flex flex-wrap gap-4 justify-between items-baseline">
              <span className="text-sm font-semibold">Protocole figé</span>
              <span className="text-[13px] text-[#6B5A70]">{E4.gel}</span>
            </div>
            <div style={{ overflowWrap: "anywhere", wordBreak: "break-all", minWidth: 0 }} className="font-mono text-[13px] leading-normal text-[#4A3A50] break-all bg-white border border-[#EFE4E0] rounded-xl px-3.5 py-3">SHA-256 : {E4.empreinte}</div>
            <a href={E4.gists.gel} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[#9E3157] hover:text-[#7A2342]">Voir la publication datée (gist public) →</a>
          </div>
          <div className="flex flex-wrap gap-4 mt-7">
            <Link href="/preuves/test-e4" target="_blank" rel="noopener noreferrer" className="bg-[#C2456F] text-white font-semibold text-[15px] px-6 py-3 rounded-full hover:bg-[#9E3157]">Lire le test, ses résultats et ses limites</Link>
            <a href={`${E4.depot}/compte-rendu/annexe-textes.md`} target="_blank" rel="noopener noreferrer" className="border-[1.5px] border-[#C2456F] text-[#9E3157] font-semibold text-[15px] px-6 py-2.5 rounded-full hover:bg-[#F6E3E0]">Consulter les {E4.nbTextes} textes</a>
          </div>
        </div>


        <section id="controles" data-niveau="controles" className="mt-16">
          <h2 className="font-display text-[28px] sm:text-[32px] tracking-[-0.01em] mb-3">{liaisons("Mécanismes de contrôle existants")}</h2>
          <p className="text-[16px] leading-relaxed text-[#4A3A50] mb-5 max-w-[760px]">Des contrôles intégrés à l&apos;outil. Ils vous montrent quelque chose avant publication ; ce ne sont pas des résultats mesurés, et chacun dit ce qu&apos;il ne fait pas.</p>
          <div className="grid gap-4 md:grid-cols-3">
            {CONTROLES.map(([titre, texte, href, lien, etat]) => (
              <div key={titre} className="carte-centree bg-white border border-[#EFE4E0] rounded-3xl p-6">
                <h3 className="font-display text-[20px] leading-[1.2] mb-2">{liaisons(titre)}</h3>
                <p className="text-[15px] leading-relaxed text-[#4A3A50]">{texte}</p>
                {etat && <p className="mt-3"><span className="inline-block text-xs font-semibold bg-[#FCF8F5] border border-[#E8DCD8] text-[#6B5A70] px-3 py-1 rounded-full">{etat}</span></p>}
                <p className="mt-3"><Link href={href} className="font-semibold text-[#9E3157] hover:text-[#7A2342]">{lien} →</Link></p>
              </div>
            ))}
          </div>
        </section>

        <section id="corrections" data-niveau="corrections" className="mt-16">
          <h2 className="font-display text-[28px] sm:text-[32px] tracking-[-0.01em] mb-3">{liaisons("Corrections publiées")}</h2>
          <div className="bg-white border border-[#EFE4E0] rounded-3xl p-6 max-w-[860px]">
            <p className="text-[16px] leading-relaxed text-[#4A3A50]">Quand un résultat est corrigé ou nuancé, la correction est publiée avec sa date, à côté du résultat concerné, sans effacer la version précédente. Le test E4 publie par ailleurs une seconde façon de compter : c&apos;est une analyse de sensibilité du résultat, pas une correction.</p>
            <p className="mt-3"><Link href="/preuves/test-e4#note-2026-12-07" className="font-semibold text-[#9E3157] hover:text-[#7A2342]">Note du 7 décembre 2026 sur le test E4 →</Link></p>
            {correction && <p className="mt-3" data-testid="preuves-article-correction"><Link href={correction.href} className="font-semibold text-[#9E3157] hover:text-[#7A2342]">Correction : ce que fait réellement le contrôle des chiffres →</Link></p>}
            <p className="mt-2"><Link href="/preuves/test-e4" className="font-semibold text-[#9E3157] hover:text-[#7A2342]">Voir le test E4 en entier →</Link></p>
          </div>
        </section>

        <section id="a-venir" data-niveau="a-venir" className="mt-16">
          <h2 className="font-display text-[28px] sm:text-[32px] tracking-[-0.01em] mb-3 text-[#6B5A70]">{liaisons("Expériences à venir")}</h2>
          <div className="rounded-3xl p-6 max-w-[860px]" style={{ border: "1.5px dashed #CDBFC4" }}>
            <p className="text-[16px] leading-relaxed text-[#6B5A70]">Rien ici n&apos;est un résultat. Une expérience n&apos;est annoncée comme telle qu&apos;une fois son protocole figé et daté, comme pour E4. Tant qu&apos;elle ne l&apos;est pas, elle ne figure pas parmi les preuves.</p>
          </div>
        </section>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <div className="bg-[#DCE9DF] rounded-[28px] p-7">
            <h3 className="text-lg font-semibold text-[#1F4030] mb-3">Ce qu'on publie ici</h3>
            <ul className="list-disc pl-5 flex flex-col gap-2 text-[15px] leading-relaxed text-[#2F4A3C]"><li>Ce qui a été figé avant d'être mesuré.</li><li>Les résultats complets, y compris ceux qui ne nous avantagent pas.</li><li>Les empreintes et les liens pour les vérifier.</li></ul>
          </div>
          <div className="bg-[#F6E3E0] rounded-[28px] p-7">
            <h3 className="text-lg font-semibold text-[#7A2342] mb-3">Ce qu'on n'y met pas</h3>
            <ul className="list-disc pl-5 flex flex-col gap-2 text-[15px] leading-relaxed text-[#4A3A50]"><li>Des témoignages ou des chiffres sans source publique.</li><li>Des promesses de portée ou de résultat.</li></ul>
          </div>
        </div>
        <p className="mt-10 text-sm leading-relaxed text-[#6B5A70]">Une empreinte prouve qu'un texte n'a pas changé depuis sa date de publication, pas qu'il est exact.</p>
      </div>
    </Shell>
  );
}
