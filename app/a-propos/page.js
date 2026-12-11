import { withSeo } from "@/lib/cms/seo";
import { notFound } from "next/navigation";
import Acc from "@/components/site/Accroche";
import Link from "next/link";
import Shell from "@/components/v2/Shell";
import { BRAND_NAME } from "@/lib/brand";
import { CONTACT_EMAIL } from "@/lib/contact";
import { A_PROPOS, champsManquants, portraitPresent } from "@/lib/aPropos";
import { aProposOuvert } from "@/lib/siteInstitutionnel";
import { preuvesOuvertes } from "@/lib/sitePreuves";
import { produitOuvert } from "@/lib/siteProduit";
import { E4 } from "@/lib/e4Page";
import { liaisons, liaisonsEm } from "@/lib/typo";
import { siteV2Actif } from "@/lib/sitePreview";

export const dynamic = "force-dynamic";

const metadataAvant = {
  title: `À propos — ${BRAND_NAME}`,
  description: "Un outil qui préfère montrer ses limites plutôt que les cacher : nos règles, qui est derrière, les questions qu'on nous pose vraiment.",
  alternates: { canonical: "/a-propos" },
};

async function metadataCode() {
  if (!siteV2Actif()) return metadataAvant;
  return {
    ...metadataAvant,
    description: "Bien communiquer commence par bien comprendre : notre conviction, ce qui guide Vercéa, notre exigence de fiabilité et qui est derrière.",
  };
}

const REGLES = [
  ["Borner ce que nous disons", "« Dans notre test » plutôt que « toujours ». Chaque résultat dit ce qu'il ne permet pas de conclure.", "#F6E3E0", "#7A2342", "#4A3A50"],
  ["Publier nos preuves", "Protocole figé avant la génération, empreinte datée, résultats et textes en accès public. Chaque chiffre renvoie à une source.", "#DCE9DF", "#2B5340", "#2F4A3C"],
  ["Ne rien promettre sur la portée", "Ni vues, ni réactions, ni conformité à LinkedIn. Nos contrôles sont des indicateurs, pas des prévisions.", "#FCE6D6", "#8A3B12", "#6E2E0E"],
  ["Vous gardez la main", "Vous relisez et vous validez. Les assistants IA préparent des brouillons, ils ne publient rien.", "#F6E3E0", "#7A2342", "#4A3A50"],
];
// Refonte (lot S8) : socle de pensée de la plateforme, affiché seulement quand le nouveau site est actif (SITE_V2 ou SITE_PREVIEW).
const PRINCIPES = [
  ["La communication est le métier.", "Celui de nos utilisateurs : experts, agences, organisations."],
  ["L'intelligence est l'outil.", "Elle propose et rédige ; elle ne décide pas à votre place."],
  ["La connaissance est la matière première.", "Ce que vous savez, documenté, est ce dont naissent les prises de parole."],
  ["La pertinence est la valeur recherchée.", "Dire ce qui compte, à la bonne personne, au bon moment."],
];
const CONVICTION_V2 = ["Nous sommes convaincus que la valeur d'une prise de parole ne réside pas uniquement dans la manière dont elle est écrite.", "Elle réside d'abord dans ce qu'elle a à transmettre.", "Derrière chaque professionnel, chaque agence, chaque organisation, il existe un capital de connaissances, d'expériences, de convictions et de savoir-faire qui ne demande qu'à s'exprimer.", "C'est autour de cette conviction que nous développons Vercéa."];
// Récit d'origine proposé en V2.1 (à valider par Jacques) : il ne reprend que les faits donnés par l'éditeur (une conversation avec une amie cheffe d'entreprise) et n'en invente aucune autre circonstance.
const RECIT_V2 = [
  "Tout est parti d'une conversation.",
  "Une amie, cheffe d'entreprise, me confiait ses difficultés à trouver le temps de communiquer, mais aussi à identifier les sujets sur lesquels prendre la parole.",
  "Je partageais ce même constat.",
  "Pourtant, nous avions tous deux beaucoup à transmettre : nos connaissances, nos expériences, nos convictions et notre regard sur nos métiers.",
  "De cette conversation est née l'idée de développer un environnement de travail qui nous aiderait à mieux mobiliser cette richesse pour communiquer.",
  "C'est ainsi qu'a commencé l'aventure Vercéa.",
];
const AMBITION_V2 = "Construire un environnement de travail qui aide les professionnels de la communication, les experts et les organisations à mobiliser leur capital éditorial, à préserver leur singularité et à inscrire leurs prises de parole dans la durée.";
const Kick = ({ children }) => <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F] mb-3">{children}</p>;

export default function AProposPage() {
  const d = A_PROPOS;
  if (!aProposOuvert(process.env, champsManquants(d))) notFound();
  const titre = siteV2Actif() ? liaisonsEm("Ce que nous croyons,", "ce que nous construisons.") : liaisonsEm("Un outil qui préfère", "montrer ses limites plutôt que les cacher.");
  const B = E4.conditions.find((c) => c.code === "B");
  const faq = [
    ["Un post généré par IA peut-il contenir un chiffre inventé ?",
      <>Cela peut arriver. Dans notre test, {B.textes} posts sur 10 d&apos;un modèle généraliste, même avec les faits fournis, contenaient au moins un élément inventé ou déformé{preuvesOuvertes() && <> (<Link href="/preuves/test-e4" className="font-semibold text-[#9E3157] underline">le test et ses limites</Link>)</>}. C&apos;est pourquoi les chiffres absents de vos documents sont signalés avant publication. Ce contrôle est indicatif : il ne prouve pas qu&apos;un chiffre est juste, relisez toujours.</>],
    [`${BRAND_NAME} me fera-t-il gagner en portée ?`, "Nous ne le promettons pas. Le contrôle de forme note la mise en forme d'un post à règles fixes ; ce n'est pas une prévision de vues ou de réactions."],
    ["Mes données et mes enregistrements, que deviennent-ils ?",
      <>L&apos;enregistrement d&apos;une dictée n&apos;est pas conservé, seul le texte que vous gardez l&apos;est. Le détail, y compris ce que nous n&apos;avons pas comme certification, est sur la page <Link href="/securite" className="font-semibold text-[#9E3157] underline">Sécurité et confidentialité</Link>.</>],
    ["Quelque chose ne va pas dans un résultat que vous publiez ?", `Écrivez-nous.${d.engagementCorrection?.trim() ? ` ${d.engagementCorrection.trim()}` : ""}`],
  ];
  return (
    <Shell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-24">
        {siteV2Actif() && (
          <section className="pb-12" data-testid="apropos-principes">
            <div className={siteV2Actif() ? "" : "entete-centre"}>
              <Kick>Notre conviction</Kick>
              <h1 className="font-display text-[38px] sm:text-[54px] leading-[1.06] tracking-[-0.02em]">{liaisons("Bien communiquer commence par bien comprendre.")}</h1>
            </div>
            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PRINCIPES.map(([t, x], i) => <li key={t} className="carte-centree bg-white border border-[#EFE4E0] rounded-3xl p-6 list-none" style={{ maxWidth: "none" }}><span className="font-display text-[15px] text-[#C2456F]" aria-hidden="true">0{i + 1}</span><strong className="block font-display text-[20px] leading-[1.2] mt-2" style={{ textWrap: "balance" }}>{t}</strong><span className="block h-px w-8 bg-[#E8DCD8] my-3" aria-hidden="true" /><span className="block text-[15px] leading-relaxed text-[#4A3A50]">{x}</span></li>)}
            </ul>
          </section>
        )}
        <section className="flex flex-wrap gap-12 items-center pb-12">
          <div className={`flex-[1_1_520px] min-w-0 ${siteV2Actif() ? "" : "entete-centre"}`}>
            <Kick>{siteV2Actif() ? "Notre ambition" : "À propos"}</Kick>
            {(() => { const H = siteV2Actif() ? "h2" : "h1"; return <H className="font-display text-[38px] sm:text-[54px] leading-[1.06] tracking-[-0.02em]">{titre[0]}<em className="text-[#C2456F]">{titre[1]}</em></H>; })()}
            {siteV2Actif() ? CONVICTION_V2.map((x) => <p key={x} className="text-[19px] leading-relaxed text-[#4A3A50] mt-4 max-w-[620px]" style={{ maxWidth: "none" }}><Acc>{x}</Acc></p>) : <p className="text-[19px] leading-relaxed text-[#4A3A50] mt-6 max-w-[560px]">Nous avons commencé par une question simple : quand une IA écrit un post, y glisse-t-elle des chiffres que personne ne lui a donnés ? Nous l&apos;avons mesuré, et c&apos;est de là que vient le produit.</p>}
          {siteV2Actif() && <p className="text-[17px] leading-relaxed text-[#2E1F33] font-semibold mt-5 max-w-[620px]" data-testid="apropos-ambition"><Acc>{AMBITION_V2}</Acc></p>}
          </div>
        </section>

        <section className="flex flex-wrap gap-12 py-12 border-t border-[#EFE4E0]">
          <div className="flex-[1_1_320px] min-w-0"><Kick>Pourquoi</Kick><h2 className="font-display text-[30px] sm:text-[38px] leading-[1.1] tracking-[-0.015em]">{liaisons(siteV2Actif() ? "L'origine de Vercéa." : "Né d'un constat, pas d'une promesse.")}</h2></div>
          <div className="flex-[2_1_480px] min-w-0 text-[17px] leading-[1.75] text-[#4A3A50] flex flex-col gap-4">
            {siteV2Actif() ? RECIT_V2.map((x) => <p key={x} style={{ maxWidth: "none" }}>{x}</p>) : <p>{d.pourquoi}</p>}
            {siteV2Actif() ? null : <p>Notre parti pris : le produit signale les chiffres absents de vos documents avant publication, et nous publions ce que nous mesurons, avec ses limites.{produitOuvert() && <> <Link href="/produit/methode" className="font-semibold text-[#9E3157] underline">Comment l&apos;outil fonctionne, étape par étape</Link>.</>}</p>}
          </div>
        </section>

        <section className="py-12">
          <Kick>{siteV2Actif() ? "Notre exigence" : "Nos règles"}</Kick>
          <h2 className="font-display text-[30px] sm:text-[40px] tracking-[-0.015em] mb-9 max-w-[700px]">{liaisons(siteV2Actif() ? "Une exigence de fiabilité, au service de votre parole." : "Quatre règles que nous nous imposons.")}</h2>
          {siteV2Actif() && <p className="text-[16px] leading-relaxed text-[#4A3A50] -mt-5 mb-9 max-w-[720px]" style={{ maxWidth: "none" }}>Vercéa compare les chiffres de vos contenus aux informations fournies et signale les écarts détectés pour faciliter votre relecture ; nous publions ce que nous mesurons, avec ses limites. Notre test E4 porte sur le moteur historique ; il ne mesure pas le contrôle des chiffres actuel.{preuvesOuvertes() && <> <Link href="/preuves" className="font-semibold text-[#9E3157] underline">Voir les preuves</Link>.</>}{produitOuvert() && <> <Link href="/produit/methode" className="font-semibold text-[#9E3157] underline">Comment l&apos;outil fonctionne</Link>.</>}</p>}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {REGLES.map(([nom, texte0, bg, num, enc], i) => { const texte = siteV2Actif() && nom === "Vous gardez la main" ? "Vous orientez, vous appréciez et vous décidez. Les assistants externes préparent des brouillons ; ils ne peuvent ni programmer ni publier." : texte0; return (
              <div key={nom} className={`${siteV2Actif() ? "carte-centree " : ""}rounded-[28px] p-7`} style={{ background: bg }}>
                <div className="w-11 h-11 rounded-full bg-white font-display text-[22px] flex items-center justify-center" style={{ color: num }}>{i + 1}</div>
                <h3 className="text-lg font-semibold mt-4 mb-2">{liaisons(nom)}</h3>
                <p className="text-[15px] leading-relaxed" style={{ color: enc }}>{texte}</p>
              </div>
            ); })}
          </div>
        </section>

        {portraitPresent(d) && (
        <section className="py-6">
            <div className="bg-white border border-[#EFE4E0] rounded-[32px] p-7 sm:p-10 flex flex-wrap gap-10 items-center">
              <div className="flex-none w-[150px] h-[190px] rounded-t-[75px] rounded-b-[14px] bg-[#F6E3E0] text-[#7A2342] font-display text-5xl flex items-center justify-center" aria-hidden="true">{d.portrait.prenomNom.trim().split(/\s+/).map((m) => m[0]).slice(0, 2).join("").toUpperCase()}</div>
              <div className="flex-[1_1_360px] min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#6B5A70] mb-1.5">Qui est derrière</p>
                <h2 className="font-display text-[28px] font-medium mb-1">{d.portrait.prenomNom}</h2>
                <p className="text-[15px] text-[#6B5A70] mb-3.5">{d.portrait.role}</p>
                <p className="text-base leading-[1.7] text-[#4A3A50]">{d.portrait.presentation}</p>
              </div>
            </div>
          </section>
        )}

        <section className="py-12 max-w-[820px]">
          <Kick>Questions fréquentes</Kick>
          <h2 className="font-display text-[30px] sm:text-[38px] tracking-[-0.015em] mb-7">{liaisons("Les questions qu'on nous pose vraiment.")}</h2>
          <div className="flex flex-col gap-3">
            {faq.map(([q, r], i) => (
              <details key={q} open={i === 0} className="bg-white border border-[#EFE4E0] rounded-[20px] px-6 py-5">
                <summary className="font-semibold text-[17px] leading-snug cursor-pointer">{q}</summary>
                <p className="mt-3 text-base leading-[1.7] text-[#4A3A50]">{r}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="pt-6">
          <div className="bg-[#F6E3E0] rounded-[32px] px-6 sm:px-12 py-10 flex flex-wrap gap-8 items-center justify-between">
            <div className="flex-[1_1_400px] min-w-0">
              <h2 className="font-display text-[26px] mb-2">Éditeur du site</h2>
              <p className="text-[15px] leading-[1.7] text-[#4A3A50]">{d.editeur.raisonSociale}, {d.editeur.formeJuridique}, {d.editeur.villeSiege}. Contact : {CONTACT_EMAIL}. Détails complets dans les <Link href="/mentions-legales" className="font-semibold text-[#9E3157] underline">mentions légales</Link>.</p>
            </div>
            <Link href="/contact" className="bg-[#C2456F] hover:bg-[#9E3157] text-white font-semibold px-6 py-3 rounded-full">Nous écrire</Link>
          </div>
        </section>
      </div>
    </Shell>
  );
}

export async function generateMetadata() {
  return withSeo("/a-propos", await metadataCode());
}
