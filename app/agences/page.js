import { withSeo } from "@/lib/cms/seo";
import { notFound } from "next/navigation";
import Link from "next/link";
import Shell from "@/components/v2/Shell";
import { BRAND_NAME } from "@/lib/brand";
import { agencesOuvert } from "@/lib/siteAgences";
import { PLANS, TRIAL_DAYS, ANNUAL_MONTHS, yearlyPrice } from "@/lib/plans";
import { MAX_AGENCY_CLIENTS, MAX_AGENCY_MEMBERS } from "@/lib/agency";
import { JOIN_HREF } from "@/lib/access";
import { liaisons, liaisonsEm } from "@/lib/typo";
import { siteV2Actif } from "@/lib/sitePreview";
import AgencesV3, { metadataAgencesV3 } from "@/components/site/AgencesV3";

export const dynamic = "force-dynamic";

const metadataAvant = {
  title: `Pour les agences — ${BRAND_NAME}`,
  description: `Gérez les publications LinkedIn de vos clients depuis un seul espace : validation par lien privé, équipe, rapport mensuel. ${TRIAL_DAYS} jours d'essai gratuit.`,
  alternates: { canonical: "/agences" },
};

// Refonte : avec SITE_V2 ou SITE_PREVIEW, la page de la refonte (components/site/AgencesV3.js) ; sinon la page d'avant, inchangée.
async function metadataCode() {
  return siteV2Actif() ? metadataAgencesV3 : metadataAvant;
}

const KICK = "text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F]";
const H2 = "font-display text-[30px] sm:text-[40px] leading-[1.12] tracking-[-0.015em]";

const BLOCS = [
  { kicker: "Chaque client a son espace", titre: "Une voix, une base, des quotas par client", points: [
    "Chaque client est un compte à part : son profil de rédaction, sa base de connaissances, ses posts, ses résultats.",
    "Les limites d'usage (images, sources, dictée, vidéo et audio) s'appliquent à chaque client, pas à l'ensemble de l'agence.",
    "Les mêmes contrôles que pour un compte seul : chiffres absents des informations signalés, contrôle de forme.",
  ] },
  { kicker: "Validation client", titre: "Votre client valide depuis un lien privé", points: [
    "Il relit et valide ses posts sans créer de compte.",
    "Relance automatique tous les 3 jours, si vous l'activez pour ce client.",
    "Vous êtes prévenus quand il valide ou commente.",
  ] },
  { kicker: "Votre équipe", titre: "Chacun voit ce qu'il doit voir", points: [
    `Jusqu'à ${MAX_AGENCY_MEMBERS} utilisateurs ; au-delà, sur contact.`,
    "Affectation des clients aux collaborateurs, avec cloisonnement possible : chacun ne voit que ses clients.",
    "Récapitulatif quotidien des posts à traiter, alerte quand une publication échoue.",
  ] },
  { kicker: "Résultats", titre: "Un rapport mensuel par client", points: [
    "Rapport partageable en lecture seule avec le client, envoyé en début de mois si vous l'activez.",
    "Commentaires, réactions et progression de chaque post publié.",
    "Pages entreprise : publication et statistiques en plus du profil personnel.",
  ] },
];

export default function AgencesPage() {
  if (!agencesOuvert()) notFound();
  if (siteV2Actif()) return <AgencesV3 />;
  const p = PLANS.agence;
  const titre = liaisonsEm("Les posts LinkedIn de vos clients,", "sans y passer vos soirées.");
  return (
    <Shell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-24">
        <div className={siteV2Actif() ? "" : "entete-centre"}>
          <p className={KICK}>Pour les agences</p>
          <h1 className="font-display text-[38px] sm:text-[56px] leading-[1.06] tracking-[-0.02em] mt-3 max-w-[860px]">{titre[0]}<em className="text-[#C2456F]">{titre[1]}</em></h1>
          <p className="text-[19px] sm:text-xl leading-relaxed text-[#4A3A50] mt-6 max-w-[720px]">
            {BRAND_NAME} rédige à partir de la matière de chaque client, vous relisez, le client valide, la publication est programmée. Un seul espace pour toute votre équipe.
          </p>
          <div className="mt-8 flex flex-wrap gap-4 justify-center">
            <Link href={JOIN_HREF} className="bg-[#C2456F] hover:bg-[#9E3157] text-white font-semibold px-7 py-3.5 rounded-full transition-colors">Démarrer l&apos;essai gratuit</Link>
            <Link href="/contact" className="font-semibold text-[#9E3157] hover:text-[#7A2342] px-4 py-3.5">Parler de votre agence</Link>
          </div>
          <p className="text-sm text-[#6B5A70] mt-4">{TRIAL_DAYS} jours d&apos;essai gratuit, sans carte bancaire.</p>
        </div>

        <div className="mt-14 grid gap-5 md:grid-cols-2">
          {BLOCS.map((b) => (
            <section key={b.kicker} className="bg-white border border-[#EFE4E0] rounded-[28px] p-7">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#C2456F]">{b.kicker}</p>
              <h2 className="font-display text-[24px] leading-[1.15] mt-2 mb-4">{liaisons(b.titre)}</h2>
              <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[15px] leading-relaxed text-[#4A3A50]">
                {b.points.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </section>
          ))}
        </div>

        <p className={`${KICK} mt-16`}>L&apos;offre Agence</p>
        <h2 className={`${H2} mt-2`}>{liaisons("Un prix pour l'agence, pas par client.")}</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-[1.2fr_1fr]">
          <div className="bg-[#F6E3E0] rounded-[28px] p-8">
            <p className="font-display text-[44px] leading-none">{p.price} €<span className="text-lg font-body-v2"> / mois HT</span></p>
            <p className="text-[15px] text-[#4A3A50] mt-3">Ou {yearlyPrice(p.price)} € HT par an : {ANNUAL_MONTHS} mois payés sur 12.</p>
            <ul className="list-disc pl-5 flex flex-col gap-2 text-[15px] leading-relaxed text-[#4A3A50] mt-5">
              <li>Jusqu&apos;à {MAX_AGENCY_CLIENTS} clients et {p.users} utilisateurs ; au-delà, sur contact.</li>
              <li>Par client : {p.imagesPerMonth} images par mois, {p.knowledgeSources} sources, {p.voiceMinutesPerMonth} minutes de dictée, {p.mediaMinutesPerMonth} minutes de vidéo et audio.</li>
              <li>Posts illimités, campagnes, veille, module Événements.</li>
            </ul>
          </div>
          <div className="bg-white border border-[#EFE4E0] rounded-[28px] p-8 flex flex-col justify-between gap-5">
            <p className="text-[15px] leading-relaxed text-[#4A3A50]">Vous gérez plus de {MAX_AGENCY_CLIENTS} clients, ou vous voulez voir l&apos;outil avec vos propres cas ? Écrivez-nous : nous répondons nous-mêmes.</p>
            <div className="flex flex-wrap gap-4 items-center">
              <Link href="/contact" className="bg-[#C2456F] hover:bg-[#9E3157] text-white font-semibold px-6 py-3 rounded-full transition-colors">Nous écrire</Link>
              <Link href="/tarifs" className="font-semibold text-[#9E3157] hover:text-[#7A2342]">Comparer les offres</Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 bg-white border border-[#EFE4E0] rounded-3xl px-7 py-6">
          <p className="text-[15px] leading-relaxed text-[#4A3A50] max-w-[640px]">Les textes générés sont des propositions : le client et vous restez maîtres de ce qui est publié, et la validation avant envoi est disponible.</p>
          <Link href="/produit/methode" className="font-semibold text-[#9E3157] hover:text-[#7A2342]">Comment l&apos;outil fonctionne</Link>
        </div>
      </div>
    </Shell>
  );
}

export async function generateMetadata() {
  return withSeo("/agences", await metadataCode());
}
