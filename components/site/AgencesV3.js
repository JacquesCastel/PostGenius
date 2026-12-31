import Link from "next/link";
import Shell from "@/components/v2/Shell";
import HeroPourQui, { Visuel, Ligne, FOC } from "@/components/site/HeroPourQui";
import { BRAND_NAME } from "@/lib/brand";
import { JOIN_HREF, pick } from "@/lib/access";
import { PLANS, TRIAL_DAYS, ANNUAL_MONTHS, yearlyPrice } from "@/lib/plans";
import { MAX_AGENCY_CLIENTS, MAX_AGENCY_MEMBERS } from "@/lib/agency";
import { liaisons } from "@/lib/typo";
import { chargerOuvertures } from "@/lib/siteNavServer";

// Univers 02 — Agence (lot S3). Servie par /agences quand le nouveau site est actif (SITE_V2 ou SITE_PREVIEW) ; sinon la page d'avant reste servie.
// Le prix, les clients, les utilisateurs et les quotas sont lus dans lib/plans.js et lib/agency.js : jamais recopiés.
// Aucune promesse chiffrée de résultat (temps, portée, marge) ; aucune fonction désactivée (voir scripts/promesses-desactivees.test.mjs).
export const metadataAgencesV3 = {
  title: `Pour les agences — ${BRAND_NAME}`,
  description: `Faites de votre connaissance client le socle de chaque prise de parole. ${BRAND_NAME} : un environnement de travail éditorial pour les agences de communication, avec un espace par client. ${TRIAL_DAYS} jours d'essai gratuit.`,
  alternates: { canonical: "/agences" },
};

const KICK = "text-[13px] font-semibold uppercase tracking-[0.1em] text-[#C2456F]";
const H2 = "font-display text-[32px] sm:text-[44px] leading-[1.1] tracking-[-0.015em]";

const DISPERSE = ["Des briefs", "Des études", "Des entretiens", "Des éléments de langage", "Des orientations éditoriales"];

const VALEUR = [
  ["Votre connaissance devient un patrimoine.", "Réunissez la matière acquise au fil des collaborations dans les espaces de vos clients."],
  ["Votre équipe travaille à partir d'un socle commun.", "Retrouvez les sources, les consignes et les contenus propres à chaque client."],
  ["Chaque client conserve sa singularité.", "Ses connaissances, son identité éditoriale et ses orientations nourrissent ses prises de parole."],
];

const DIMENSIONS = [
  { nom: "Capitalisez", texte: "Réunissez ce que vous savez de chaque client.", points: [
    "Une base de connaissances par client : documents PDF et Word, liens, notes, dictée.",
    "Un profil de rédaction propre à chaque client : ton, langue, mots à privilégier ou à éviter, posts passés.",
    "Des éléments de langage proposés puis validés, qui restent attachés au client.",
  ] },
  { nom: "Concevez", texte: "Donnez une direction éditoriale à chaque client.", points: [
    "Des piliers éditoriaux et des recommandations de sujets, chacune avec son angle et la raison de sa pertinence.",
    "Des campagnes structurées, pour penser une série de prises de parole plutôt qu'un post isolé.",
    "Une veille connectée, pour nourrir les orientations.",
  ] },
  { nom: "Produisez", texte: "Rédigez à partir de la matière du client.", points: [
    "La rédaction s'appuie sur les sources du client, et vous voyez d'où vient ce qui est écrit.",
    "Les chiffres du texte sont comparés aux informations du client et les écarts détectés sont signalés, pour faciliter la relecture ; le contrôle de forme note l'accroche, la longueur et l'aération.",
    "Vos retouches récurrentes peuvent devenir des consignes que vous validez.",
  ] },
  { nom: "Pilotez", texte: "Organisez, validez, diffusez, suivez.", points: [
    "Le client relit et valide depuis un lien privé, sans créer de compte ; relance automatique tous les 3 jours si vous l'activez.",
    "Un planning et une file de publication, un récapitulatif quotidien des posts à traiter, une alerte quand une publication échoue.",
    "Un rapport mensuel par client, partageable en lecture seule.",
  ] },
];

export default async function AgencesV3() {
  const o = await chargerOuvertures();
  const p = PLANS.agence;
  const cta = "bg-[#C2456F] hover:bg-[#9E3157] text-white font-semibold px-7 py-3.5 rounded-full transition-colors";
  const ctaSec = "border-[1.5px] border-[#C2456F] text-[#9E3157] hover:bg-[#F6E3E0] font-semibold px-7 py-3 rounded-full transition-colors";
  return (
    <Shell>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        {/* Hero */}
        <HeroPourQui
          testid="agences-hero"
          kicker="02 · Agence"
          titre={liaisons("Faites de votre connaissance client le socle de chaque prise de parole.")}
          intro={<p style={{ maxWidth: "none" }}>Vous connaissez vos clients, leurs enjeux, leurs expertises et leur singularité. {BRAND_NAME} vous aide à mobiliser cette connaissance pour concevoir, produire et piloter leurs prises de parole.</p>}
          aside="Un environnement de travail éditorial pensé pour les agences de communication."
          boutons={<>
            <Link href="/contact" className={`${cta} inline-flex items-center min-h-11 ${FOC}`}>Demander une démonstration personnalisée</Link>
            <Link href={JOIN_HREF} className={`${ctaSec} inline-flex items-center min-h-11 ${FOC}`}>{pick("Demander une invitation", "Démarrer l'essai gratuit")}</Link>
          </>}
          note={pick("Accès offert aux testeurs invités.", `${TRIAL_DAYS} jours d'essai gratuit, sans carte bancaire.`)}
          visuel={
            <Visuel testid="agences-hero-visuel" arriere="Connaissance client" avant="Validation" entete="Vos clients">
              <ul className="flex flex-col gap-2.5" style={{ maxWidth: "none" }}>
                <Ligne titre="Cabinet d'architecture" etat="2 posts à valider" ton="attente" />
                <Ligne titre="Industrie" etat="Programmé jeudi" ton="ok" />
                <Ligne titre="Organisme de formation" etat="Brouillon" ton="neutre" />
              </ul>
            </Visuel>
          }
        />

        {/* Problématique */}
        <section className="py-16 sm:py-24 border-t border-[#EFE4E0]" data-testid="agences-probleme">
          <div className="grid gap-12 lg:grid-cols-[1fr_1fr] items-center">
            <div>
              <p className={KICK}>Le constat</p>
              <h2 className={`${H2} mt-3`}>{liaisons("D'une mission à l'autre, ne repartez pas de zéro.")}</h2>
              <div className="text-[17px] leading-[1.7] text-[#4A3A50] mt-6 space-y-4 max-w-[520px]">
                <p>Au fil des collaborations, votre agence accumule une connaissance précieuse de ses clients.</p>
                <p>Mais cette connaissance se disperse souvent entre les documents, les échanges et les membres de l&apos;équipe.</p>
                <p>{BRAND_NAME} vous permet de réunir cette matière dans des espaces dédiés à vos clients et de la mobiliser dans votre production éditoriale.</p>
              </div>
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 sm:gap-6" aria-label="Des connaissances dispersées réunies dans un espace par client">
              <ul className="flex flex-col gap-2.5">
                {DISPERSE.map((d, i) => (
                  <li key={d} className="font-display italic text-[17px] sm:text-[19px] text-[#6B5A70] border-b border-[#E8DCD8] pb-1.5" style={{ marginLeft: `${(i % 3) * 10}px` }}>{d}</li>
                ))}
              </ul>
              <span aria-hidden className="text-[#C2456F] text-3xl">→</span>
              <div className="rounded-[24px] bg-[#2E1F33] text-[#FCF8F5] p-5 sm:p-6 shadow-[0_24px_50px_rgba(46,31,51,0.18)]">
                <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#F2B7C9]">Un espace par client</p>
                <p className="font-display text-[22px] sm:text-[26px] leading-[1.1] mt-2">Sa connaissance, sa voix, ses règles</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Proposition de valeur : quatre dimensions */}
      <section className="bg-white border-y border-[#EFE4E0]" data-testid="agences-dimensions">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-20 sm:py-28">
          <p className={KICK}>Votre méthode, notre environnement de travail</p>
          <h2 className={`${H2} mt-3 max-w-[820px]`}>{liaisons("Votre agence définit les orientations. Vercéa vous accompagne dans leur mise en œuvre.")}</h2>
          <div className="mt-12 grid gap-x-10 gap-y-12 md:grid-cols-2">
            {DIMENSIONS.map((d, i) => (
              <div key={d.nom} className="border-t-2 border-[#2E1F33] pt-5">
                <p className="font-display text-[15px] text-[#C2456F]">0{i + 1}</p>
                <h3 className="font-display text-[32px] leading-[1.05] mt-1">{d.nom}</h3>
                <p className="font-display italic text-[19px] text-[#9E3157] mt-2">{d.texte}</p>
                <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[15px] leading-relaxed text-[#4A3A50] mt-4">
                  {d.points.map((t) => <li key={t}>{t}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-semibold">
            {o.produit && <Link href="/produit/methode" className="text-[#9E3157] hover:text-[#7A2342]">Comment l&apos;outil fonctionne →</Link>}
            {o.demos && <Link href="/demonstrations#agence" className="text-[#9E3157] hover:text-[#7A2342]">Voir la démonstration Agence →</Link>}
          </p>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        {/* Valeur de l'agence */}
        <section className="pt-20 sm:pt-28" data-testid="agences-valeur">
          <p className={KICK}>Ce qui fait votre valeur</p>
          <h2 className={`${H2} mt-3 max-w-[820px]`}>{liaisons("Préservez ce qui fait la valeur de votre agence.")}</h2>
          <p className="text-[18px] leading-[1.7] text-[#4A3A50] mt-6 max-w-[760px]">Votre valeur ne réside pas uniquement dans les contenus que vous produisez. Elle réside dans votre connaissance des clients, votre discernement et votre capacité à construire des réponses singulières.</p>
          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {VALEUR.map(([titre, texte]) => (
              <li key={titre} className="carte-centree bg-white border border-[#EFE4E0] rounded-3xl p-6 list-none" style={{ maxWidth: "none" }}>
                <h3 className="font-display text-[22px] leading-[1.2]">{liaisons(titre)}</h3>
                <p className="text-[15px] leading-relaxed text-[#4A3A50] mt-3">{texte}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Organisation multiclient */}
        <section className="py-20 sm:py-28" data-testid="agences-multiclient">
          <p className={KICK}>Organisation multiclient</p>
          <h2 className={`${H2} mt-3 max-w-[760px]`}>{liaisons("Plusieurs clients. Plusieurs identités. Un environnement de travail.")}</h2>
          <div className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-3">
            {[
              ["Chaque client a son espace", `Un compte à part : son profil de rédaction, sa base de connaissances, ses posts, ses résultats. Les limites d'usage s'appliquent à chaque client, pas à l'ensemble de l'agence.`],
              ["Votre équipe, chacun sa vue", `Jusqu'à ${MAX_AGENCY_MEMBERS} utilisateurs ; au-delà, sur contact. Affectation des clients aux collaborateurs, avec cloisonnement possible : chacun ne voit que ses clients.`],
              ["Des pages et des événements", "Publication sur le profil personnel et sur la page entreprise du client, avec ses statistiques. Un module Événements pour préparer les prises de parole autour d'un salon ou d'un forum."],
            ].map(([t, d]) => (
              <div key={t}>
                <h3 className="font-display text-[24px] leading-[1.15]">{liaisons(t)}</h3>
                <p className="text-[15px] leading-relaxed text-[#4A3A50] mt-3">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Fiabilité */}
        <section className="pb-20 sm:pb-28" data-testid="agences-fiabilite">
          <div className="bg-[#F6E3E0] rounded-[32px] p-7 sm:p-12 grid gap-10 lg:grid-cols-[1fr_1fr]">
            <div>
              <p className={KICK.replace("#C2456F", "#9E3157")}>Fiabilité</p>
              <h2 className={`${H2} mt-3`}>{liaisons("La fiabilité fait aussi partie de votre métier.")}</h2>
              <p className="text-[17px] leading-relaxed text-[#4A3A50] mt-5 max-w-[480px]">Voici ce qui existe, et ce que cela ne prouve pas.</p>
              <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-semibold">
                {o.preuves && <Link href="/preuves/test-e4" className="text-[#9E3157] hover:text-[#7A2342]">Le test E4 et ses limites →</Link>}
                {o.produit && <Link href="/produit/verification" className="text-[#9E3157] hover:text-[#7A2342]">Les chiffres à vérifier →</Link>}
              </p>
            </div>
            <ul className="list-disc pl-5 flex flex-col gap-3 text-[16px] leading-relaxed text-[#4A3A50]">
              <li>Les chiffres du texte sont comparés aux informations du client ; les écarts détectés sont signalés (six au plus). Le contrôle ne prouve pas qu&apos;un chiffre est juste : relisez.</li>
              <li>Le contrôle de forme applique des règles fixes. Ce n&apos;est ni une mesure de pertinence ni une prévision de vues.</li>
              <li>Les textes générés sont des propositions. L&apos;agence reste responsable de ce qui est publié, et la validation du client avant envoi est disponible.</li>
              <li>Aucune promesse de portée, de vues ou de réactions, et aucune garantie de conformité à LinkedIn.</li>
            </ul>
          </div>
        </section>

        {/* Offre */}
        <section className="pb-20 sm:pb-28" data-testid="agences-offre">
          <p className={KICK}>L&apos;offre Agence</p>
          <h2 className={`${H2} mt-3`}>{liaisons("Un prix pour l'agence, pas par client.")}</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-[1.2fr_1fr]">
            <div className="bg-white border border-[#EFE4E0] rounded-[28px] p-8">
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
              <Link href="/tarifs" className="font-semibold text-[#9E3157] hover:text-[#7A2342]">Comparer les offres →</Link>
            </div>
          </div>
        </section>

        {/* Conversion */}
        <section className="pb-24" data-testid="agences-conversion">
          <div className="bg-[#2E1F33] text-[#FCF8F5] rounded-[36px] px-6 sm:px-14 py-12 sm:py-16 flex flex-wrap gap-8 items-center justify-between">
            <div className="flex-[1_1_440px] min-w-0">
              <h2 className="font-display text-[32px] sm:text-[44px] leading-[1.08] tracking-[-0.015em]">{liaisons("Et si nous partions de votre manière de travailler ?")}</h2>
              <p className="text-[17px] leading-relaxed text-[#E6D9E0] mt-4">Une démonstration personnalisée, à partir de vos propres cas de clients.</p>
            </div>
            <Link href="/contact" className="bg-[#C2456F] hover:bg-[#9E3157] text-white font-semibold px-7 py-3.5 rounded-full transition-colors">Demander une démonstration personnalisée</Link>
          </div>
        </section>
      </div>
    </Shell>
  );
}
