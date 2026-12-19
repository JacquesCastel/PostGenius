import Link from "next/link";
import Shell from "@/components/v2/Shell";
import { BRAND_NAME } from "@/lib/brand";
import { liaisons } from "@/lib/typo";
import { PLANS } from "@/lib/plans";
import { SEAT_PRICES } from "@/lib/entrepriseSeats";

// Univers 03 — Entreprise : programme pilote et offre Entreprise (tarif publié, ouverture par le pilote).
// Aucune promesse de connexion unique, de certification ni de fonction absente : chaque ligne de l'offre correspond à une fonction livrée (docs/site-commercial/MATRICE_PROMESSES.md).
// Les prix viennent de lib/plans.js et lib/entrepriseSeats.js, jamais recopiés. Les conditions du pilote (durée, places, gratuité) ne sont pas fixées ici : elles sont précisées lors de l'échange.
export const metadataEntreprisesV3 = {
  title: `Pour les entreprises — ${BRAND_NAME}`,
  description: `Faites parler les savoir-faire de votre organisation. ${BRAND_NAME} recrute des organisations pour un programme pilote autour du capital de connaissances et de la communication éditoriale.`,
  alternates: { canonical: "/entreprises" },
};

const KICK = "text-[13px] font-semibold uppercase tracking-[0.1em] text-[#C2456F]";
const H2 = "font-display text-[32px] sm:text-[44px] leading-[1.1] tracking-[-0.015em]";
const LI = { maxWidth: "none" };

const PROBLEMES = [
  "Ce que l'organisation sait est dispersé : dans des documents, des études, des équipes, des têtes.",
  "Ceux qui savent n'ont pas le temps de s'exprimer ; ceux qui s'expriment n'ont pas toujours accès à ce que les autres savent.",
  "Les prises de parole se ressemblent, ou se contredisent d'un service à l'autre.",
];

const CAPACITES = [
  ["Réunir la connaissance", "Une base de documents, de liens et de notes, avec une dictée vocale pour recueillir un savoir-faire à l'oral. Rien n'est retenu sans un clic."],
  ["Définir une voix", "Un profil de rédaction : activité, cible, ton, mots à privilégier ou à éviter."],
  ["Orienter", "Des recommandations de sujets, chacune avec son angle et la raison de sa pertinence ; des piliers éditoriaux."],
  ["Rédiger et contrôler", "Un texte appuyé sur les sources, dont les chiffres sont comparés aux informations fournies (les écarts détectés sont signalés), et un contrôle de forme."],
  ["Valider avant diffusion", "Calendrier, validation avant envoi, publication avec l'autorisation OAuth de LinkedIn."],
];

const OFFRE = [
  `${PLANS.entreprise.users} utilisateurs inclus, chacun avec un rôle : administrateur, éditeur, validateur ou lecteur`,
  `${PLANS.entreprise.clients} pages LinkedIn, chacune avec son espace (profil de rédaction, posts, campagnes)`,
  "Circuit de validation interne configurable : un post n'est programmé qu'une fois validé",
  "Double authentification, que l'organisation peut rendre obligatoire",
  "Journal d'activité : qui a fait quoi, sur quelle page, avec export CSV",
  "Tableau de bord de pilotage : posts, résultats LinkedIn avec le nombre de posts mesurés, délais de validation, et bilan mensuel par e-mail",
  "Publication et statistiques des pages entreprise, campagnes guidées, veille connectée, module Événements",
];

const CADRE = [
  ["Une question de départ", "Nous partons d'une situation réelle de votre organisation : quelle connaissance voulez-vous faire parler, et pour qui ?"],
  ["Un périmètre limité", "Un petit nombre de personnes et de sujets, choisis ensemble, pour apprendre sans engager toute l'organisation."],
  ["Des retours réguliers", "Nous regardons ensemble ce qui fonctionne, ce qui manque, ce qui ne sert pas."],
  ["Un bilan écrit", "À la fin, un bilan de ce que l'outil a permis et de ce qu'il ne permet pas."],
];

const OBJECTIFS = [
  "Comprendre comment une organisation mobilise ses connaissances pour communiquer.",
  "Identifier ce qui manque à l'outil pour ce cas d'usage, avant de promettre quoi que ce soit.",
  "Éprouver les contrôles et la validation dans un contexte d'équipe.",
];

const CONDITIONS = [
  "Une organisation dont la communication s'appuie sur des savoirs ou des savoir-faire à faire connaître.",
  "Un interlocuteur disponible pour les retours, et quelques personnes qui testent réellement.",
  "Des contenus que vous avez le droit d'utiliser : vous restez responsable de ce que vous déposez.",
  "Les modalités (durée, nombre de participants, conditions financières) sont précisées lors de l'échange, et non fixées sur cette page.",
];

const SECURITE = [
  "Aucun mot de passe LinkedIn ne nous est confié : la publication passe par l'autorisation OAuth de LinkedIn.",
  "Dictée vocale : l'enregistrement n'est pas conservé, seul le texte que vous gardez l'est.",
  "La validation avant publication est disponible avec les offres Pro et Agence ; vous pouvez la désactiver ou activer vous-même la publication autonome.",
  "Nous n'avons pas de certification SOC 2 ni ISO 27001.",
];

const NON_PROPOSE = [
  "Pas de connexion unique (SSO) ni de gestion fine des droits propre aux grandes organisations.",
  "Pas d'achat en ligne pour l'instant : l'offre s'ouvre avec vous, par le programme pilote.",
  "Pas de page LinkedIn au-delà de cinq, ni de plus de vingt-cinq utilisateurs, sans nous écrire.",
  "Double authentification par saisie de la clé de l'application : pas de QR code pour l'instant.",
];

export default function EntreprisesV3() {
  const cta = "bg-[#C2456F] hover:bg-[#9E3157] text-white font-semibold px-7 py-3.5 rounded-full transition-colors";
  return (
    <Shell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-24" data-testid="entreprises-v3">
        <header className="pt-6 sm:pt-10 pb-6 text-center entete-centre" data-testid="entreprises-hero">
          <p className={KICK}>03 · Entreprise · programme pilote</p>
          <h1 className="font-display text-[36px] sm:text-[48px] lg:text-[60px] leading-[1.05] tracking-[-0.025em] mt-5 max-w-[1000px] mx-auto">{liaisons("Faites parler les savoir-faire de votre organisation.")}</h1>
          <p className="text-[19px] sm:text-[21px] leading-[1.55] text-[#4A3A50] mt-8 max-w-[720px] mx-auto">{BRAND_NAME} recrute des organisations pour un programme pilote : éprouver, avec elles, comment un capital de connaissances devient des prises de parole singulières et pertinentes.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3"><Link href="/contact?sujet=pilote" className={cta}>Participer au programme pilote</Link></div>
        </header>

        <section className="mt-16" data-testid="entreprises-probleme">
          <p className={KICK}>La problématique</p>
          <h2 className={`${H2} mt-3 max-w-[780px]`}>{liaisons("Une organisation sait plus qu'elle ne dit.")}</h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {PROBLEMES.map((p) => <li key={p} className="carte-centree bg-white border border-[#EFE4E0] rounded-3xl p-6 text-[16px] leading-relaxed text-[#4A3A50] list-none" style={LI}>{p}</li>)}
          </ul>
        </section>

        <section className="mt-16" data-testid="entreprises-capacites">
          <p className={KICK}>Ce qui est disponible aujourd&apos;hui</p>
          <h2 className={`${H2} mt-3`}>{liaisons("Expérimentons de nouvelles façons de valoriser les connaissances de votre organisation.")}</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-5">
            {CAPACITES.map(([t, x], i) => (
              <li key={t} className="border-t border-[#E8DCD8] pt-4 min-w-0">
                <p className="font-display text-[15px] text-[#C2456F]">0{i + 1}</p>
                <h3 className="font-display text-[20px] leading-[1.15] mt-1">{t}</h3>
                <p className="text-[15px] leading-relaxed text-[#4A3A50] mt-2">{x}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16" data-testid="entreprises-offre">
          <p className={KICK}>L&apos;offre Entreprise</p>
          <h2 className={`${H2} mt-3`}>{liaisons("Un forfait pour votre équipe, ses pages et son circuit de validation.")}</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
            <div className="bg-white border border-[#EFE4E0] rounded-[28px] p-7 min-w-0">
              <p className="font-display text-[44px] leading-none">{PLANS.entreprise.price} €<span className="text-[18px] text-[#4A3A50]"> HT par mois</span></p>
              <p className="text-[15px] leading-relaxed text-[#4A3A50] mt-4">Place en plus : {SEAT_PRICES.author} € HT par mois pour un auteur (administrateur ou éditeur), {SEAT_PRICES.validator} € HT par mois pour un validateur ou un lecteur. Facturée au prorata quand vous ajoutez quelqu&apos;un.</p>
              <p className="text-[15px] leading-relaxed text-[#4A3A50] mt-3">Facturation annuelle possible : neuf mois payés sur douze. Résiliable à tout moment, avec effet en fin de période payée.</p>
            </div>
            <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[16px] leading-relaxed text-[#4A3A50] min-w-0">{OFFRE.map((l) => <li key={l} style={LI}>{l}</li>)}</ul>
          </div>
          <p className="text-[15px] text-[#4A3A50] mt-6">L&apos;offre est ouverte aux organisations du programme pilote : écrivez-nous, nous la mettons en place avec vous.</p>
        </section>

        <section className="mt-16 bg-[#2E1F33] text-[#FCF8F5] rounded-[32px] p-7 sm:p-12" data-testid="entreprises-cadre">
          <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-[#F2B7C9]">Le cadre d&apos;expérimentation</p>
          <h2 className={`${H2} mt-3`}>{liaisons("Apprendre ensemble, sur un périmètre limité.")}</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {CADRE.map(([t, x], i) => (
              <li key={t} className="border-t border-white/20 pt-5 min-w-0">
                <p className="font-display text-[15px] text-[#F2B7C9]">0{i + 1}</p>
                <h3 className="font-display text-[22px] leading-[1.15] mt-1.5">{t}</h3>
                <p className="text-[15px] leading-relaxed text-[#E6D9E0] mt-2.5">{x}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-16 grid gap-6 md:grid-cols-2">
          <section className="bg-white border border-[#EFE4E0] rounded-[28px] p-7" data-testid="entreprises-objectifs">
            <h2 className="font-display text-[28px] mb-4">{liaisons("Les objectifs du pilote")}</h2>
            <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[16px] leading-relaxed text-[#4A3A50]">{OBJECTIFS.map((l) => <li key={l} style={LI}>{l}</li>)}</ul>
          </section>
          <section className="bg-white border border-[#EFE4E0] rounded-[28px] p-7" data-testid="entreprises-conditions">
            <h2 className="font-display text-[28px] mb-4">{liaisons("Les conditions de participation")}</h2>
            <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[16px] leading-relaxed text-[#4A3A50]">{CONDITIONS.map((l) => <li key={l} style={LI}>{l}</li>)}</ul>
          </section>
        </div>

        <section className="mt-6 grid gap-6 md:grid-cols-2" data-testid="entreprises-securite">
          <div className="bg-[#DCE9DF] rounded-[28px] p-7">
            <h2 className="font-display text-[28px] mb-4 text-[#1F4030]">{liaisons("Ce que nous pouvons affirmer")}</h2>
            <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[16px] leading-relaxed text-[#2F4A3C]">{SECURITE.map((l) => <li key={l} style={LI}>{l}</li>)}</ul>
            <p className="mt-4"><Link href="/securite" className="font-semibold text-[#1F4030] underline">Sécurité et confidentialité →</Link></p>
          </div>
          <div className="bg-[#FCE6D6] rounded-[28px] p-7">
            <h2 className="font-display text-[28px] mb-4 text-[#2E1F33]">{liaisons("Ce que nous ne proposons pas")}</h2>
            <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[16px] leading-relaxed text-[#6E2E0E]">{NON_PROPOSE.map((l) => <li key={l} style={LI}>{l}</li>)}</ul>
          </div>
        </section>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-5 bg-white border border-[#EFE4E0] rounded-[28px] px-7 py-8">
          <p className="font-display text-[24px] leading-snug max-w-[560px]">{liaisons("Et si nous commencions par ce que votre organisation sait ?")}</p>
          <Link href="/contact?sujet=pilote" className={cta}>Participer au programme pilote</Link>
        </div>
      </div>
    </Shell>
  );
}
