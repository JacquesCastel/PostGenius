import { withSeo } from "@/lib/cms/seo";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BROUILLON_EXPERT, CONTROLE_EXPERT, NOTE_EXPERT } from "@/components/site/demoExpert";
import Shell from "@/components/v2/Shell";
import HeroPourQui, { Visuel, FOC } from "@/components/site/HeroPourQui";
import { consultantsOuvert } from "@/lib/siteNouvellesPages";
import { chargerOuvertures } from "@/lib/siteNavServer";
import { BRAND_NAME } from "@/lib/brand";
import { JOIN_HREF, pick } from "@/lib/access";
import { PLANS, TRIAL_DAYS } from "@/lib/plans";
import { liaisons } from "@/lib/typo";

// Univers 01 — Expert (lot S2). Fermée (404) tant que SITE_CONSULTANTS, SITE_V2 ou SITE_PREVIEW n'est pas posé.
// Texte : base rédactionnelle du brief de refonte, ajustable. Chaque phrase décrit une capacité existante ; l'offre est lue dans lib/plans.js.
export const dynamic = "force-dynamic";
const metadataCode = {
  title: `Consultants et experts — ${BRAND_NAME}`,
  description: `Votre expertise mérite d'être entendue. ${BRAND_NAME} vous aide à mobiliser vos connaissances, vos convictions et votre expérience pour développer des prises de parole singulières.`,
  alternates: { canonical: "/consultants-experts" },
};

const KICK = "text-[13px] font-semibold uppercase tracking-[0.1em] text-[#C2456F]";
const H2 = "font-display text-[32px] sm:text-[44px] leading-[1.1] tracking-[-0.015em]";

const AXES = [
  ["Votre expertise est votre première matière éditoriale.", "Ce que vous savez de votre métier, ce que vous avez compris en le pratiquant, ce que vous défendez : c'est la matière dont Vercéa part, pas un modèle générique."],
  ["Vos documents et vos expériences nourrissent vos prises de parole.", "Études de cas, notes de mission, articles, liens, notes, ou quelques minutes de dictée : vous les déposez, et la rédaction s'appuie dessus. Vous voyez d'où vient ce qui est écrit."],
  ["Votre singularité mérite d'être préservée.", "Votre identité d'écriture, vos mots à privilégier ou à éviter, vos publications passées et vos consignes guident chaque texte, pour qu'il vous ressemble d'une fois sur l'autre."],
  ["Vos connaissances s'enrichissent et se mobilisent progressivement.", "Rien n'oblige à tout dire dès le départ : vous commencez par ce que vous savez, puis vous ajoutez des sources au fil du temps, et vos corrections récurrentes peuvent devenir des consignes que vous validez."],
  ["Votre expertise gagne à être transmise.", "Ce que vous avez compris en pratiquant votre métier peut éclairer d'autres professionnels. Vercéa vous aide à le formuler, pour que votre savoir-faire soit reconnu pour ce qu'il est."],
  ["Une présence professionnelle se construit dans la durée.", "Un sujet, puis une série, puis une ligne éditoriale : en donnant de la continuité à vos prises de parole, vous construisez progressivement votre autorité professionnelle. Aucun résultat de notoriété n'est promis : c'est un travail régulier, que Vercéa vous aide à organiser."],
  ["Vous gardez la maîtrise de vos contenus.", "Les textes sont des propositions. Vous retouchez, vous décidez, et avec la validation avant publication (offre Pro), rien n'est envoyé sans votre accord tant que vous la gardez activée."],
];

// Scénario préparé, entièrement fictif : il montre le parcours d'une connaissance à un contenu avec des capacités disponibles
// (sources, recommandation avec angle et justification, brouillon, signalement des chiffres absents). Ce n'est pas un résultat de test.
const ETAPES = [
  ["La source", `Une note de mission que vous avez déposée : ${NOTE_EXPERT}`],
  ["La connaissance mobilisée", "Le passage retrouvé dans votre base : le choix des indicateurs avant le lancement, et la comparaison des 9 et des 5 missions."],
  ["Votre identité éditoriale", "Vos consignes : ton posé, pas d'émojis, deux hashtags au plus, vos mots « accompagner » et « arbitrer »."],
  ["L'angle proposé", "Sujet : mesurer avant de lancer. Angle : une conviction de terrain, appuyée sur votre propre retour d'expérience. Pourquoi cet angle : il part d'un constat que vous êtes seul à pouvoir faire."],
  ["Le brouillon et le contrôle", "Le texte est rédigé à votre voix. Les chiffres « 14 », « 9 » et « 5 » sont retrouvés dans votre note ; les chiffres du texte sont comparés à vos documents et les écarts détectés vous sont signalés. Vous relisez, puis vous décidez."],
];

export default async function ConsultantsExpertsPage() {
  if (!consultantsOuvert()) notFound();
  const o = await chargerOuvertures();
  const ess = PLANS.essentiel, pro = PLANS.pro;
  const cta = "bg-[#C2456F] hover:bg-[#9E3157] text-white font-semibold px-7 py-3.5 rounded-full transition-colors";
  const ctaSec = "border-[1.5px] border-[#C2456F] text-[#9E3157] hover:bg-[#F6E3E0] font-semibold px-7 py-3 rounded-full transition-colors";
  return (
    <Shell>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        {/* Promesse */}
        <HeroPourQui
          testid="expert-hero"
          kicker="01 · Expert"
          titre={liaisons("Votre expertise mérite d'être entendue.")}
          intro={<>
            <p style={{ maxWidth: "none" }}>Au fil de vos expériences, vous avez développé bien plus qu&apos;un savoir-faire : des convictions, une manière de comprendre votre métier et un regard singulier sur ses enjeux.</p>
            <p style={{ maxWidth: "none" }}>{BRAND_NAME} vous aide à donner une expression à cette expertise, à nourrir votre réflexion éditoriale et à construire une présence professionnelle qui vous ressemble.</p>
          </>}
          aside="Pour les consultants, les indépendants, les experts et les professionnels qui ont quelque chose à transmettre."
          boutons={<>
            <Link href={JOIN_HREF} className={`${cta} inline-flex items-center min-h-11 ${FOC}`}>Valoriser mon expertise</Link>
            {o.demos && <Link href="/demonstrations#expert" className={`${ctaSec} inline-flex items-center min-h-11 ${FOC}`}>Voir la démonstration</Link>}
          </>}
          visuel={
            <Visuel testid="expert-hero-visuel" arriere="Note de mission" avant="Dictée" entete="Brouillon de post">
              <p className="text-base leading-[1.65]" style={{ maxWidth: "none" }}>{BROUILLON_EXPERT[0]}</p>
              <div className="mt-4 bg-[#E4F1E8] rounded-2xl px-4 py-3 text-sm leading-relaxed text-[#1C4A30]">{CONTROLE_EXPERT}</div>
            </Visuel>
          }
        />

        {/* Axes argumentaires */}
        <section className="py-16 sm:py-24 border-t border-[#EFE4E0]" data-testid="expert-axes">
          <p className={KICK}>Ce que Vercéa fait de votre expertise</p>
          <ol className="mt-10 border-t border-[#E8DCD8]">
            {AXES.map(([titre, texte], i) => (
              <li key={titre} className="grid gap-4 lg:grid-cols-[90px_1.1fr_1fr] py-8 border-b border-[#E8DCD8]" style={{ maxWidth: "none" }}>
                <p className="font-display text-[40px] sm:text-[48px] leading-none text-[#C2456F]">0{i + 1}</p>
                <h2 className="font-display text-[26px] sm:text-[30px] leading-[1.15]">{liaisons(titre)}</h2>
                <p className="text-[16px] leading-relaxed text-[#4A3A50] lg:max-w-[460px]">{texte}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Démonstration préparée */}
      <section className="bg-[#2E1F33] text-[#FCF8F5]" data-testid="expert-demo">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-20 sm:py-28">
          <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-[#F2B7C9]">D'une connaissance à un contenu</p>
          <h2 className="font-display text-[32px] sm:text-[44px] leading-[1.1] tracking-[-0.015em] mt-3 max-w-[820px]">{liaisons("Voir comment ce que vous savez devient une prise de parole.")}</h2>
          <p className="mt-5 inline-block bg-white/10 text-[#F2D8E2] text-sm font-semibold px-4 py-2 rounded-full">Scénario préparé à partir de fonctionnalités disponibles · données entièrement fictives · ce n&apos;est pas un résultat de test</p>
          <ol className="mt-12 grid gap-x-12 gap-y-9 md:grid-cols-2">
            {ETAPES.map(([titre, texte], i) => (
              <li key={titre} className="border-t border-white/20 pt-5">
                <p className="font-display text-[15px] text-[#F2B7C9]">0{i + 1}</p>
                <h3 className="font-display text-[24px] leading-[1.15] mt-1.5">{titre}</h3>
                <p className="text-[15px] leading-relaxed text-[#E6D9E0] mt-2.5">{texte}</p>
              </li>
            ))}
          </ol>
          <div className="mt-12 bg-white text-[#2E1F33] rounded-[28px] p-6 sm:p-8 shadow-[0_24px_50px_rgba(0,0,0,0.25)]" data-testid="expert-brouillon">
            <div className="flex justify-between items-center mb-4">
              <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#6B5A70]">Brouillon de post</span>
              <span className="text-xs font-semibold bg-[#F6E3E0] text-[#7A2342] px-3 py-1 rounded-full">Exemple fictif</span>
            </div>
            {BROUILLON_EXPERT.map((p) => <p key={p} className="text-base leading-[1.65] mb-3 last:mb-0" style={{ maxWidth: "none" }}>{p}</p>)}
            <div className="mt-4 bg-[#DCE9DF] rounded-2xl px-4 py-3 text-sm leading-relaxed text-[#1F4030]">{CONTROLE_EXPERT}</div>
          </div>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        {/* Offre */}
        <section className="py-20 sm:py-28" data-testid="expert-offre">
          <p className={KICK}>Pour commencer</p>
          <h2 className={`${H2} mt-3 max-w-[760px]`}>{liaisons("Choisissez l'offre adaptée à votre pratique.")}</h2>
          <p className="text-[17px] leading-relaxed text-[#4A3A50] mt-5 max-w-[640px]">Vous choisissez l&apos;offre qui convient à votre usage, Essentiel ou Pro. Le détail et les tarifs sont sur la page des <Link href="/tarifs" className="font-semibold text-[#9E3157] hover:underline">tarifs</Link>.</p>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {[ess, pro].map((p) => (
              <div key={p.id} className="bg-white border border-[#EFE4E0] rounded-[28px] p-7">
                <p className="font-display text-[28px] leading-none">{p.name}</p>
                <ul className="list-disc pl-5 flex flex-col gap-2 text-[15px] leading-relaxed text-[#4A3A50] mt-5">
                  <li>{p.postsPerMonth == null ? "Posts illimités" : `${p.postsPerMonth} posts par mois`}.</li>
                  <li>Jusqu&apos;à {p.knowledgeSources} sources dans votre base de connaissances.</li>
                  <li>{p.voiceMinutesPerMonth} minutes de dictée par mois.</li>
                  {p.orgPublish && <li>Profil personnel et page entreprise.</li>}
                  {p.veille && <li>Veille et campagnes.</li>}
                </ul>
              </div>
            ))}
          </div>
          <p className="text-sm text-[#6B5A70] mt-6">{pick("Accès offert aux testeurs invités, sans carte bancaire.", `${TRIAL_DAYS} jours d'essai gratuit, sans carte bancaire.`)}</p>
        </section>

        {/* Conversion */}
        <section className="pb-24">
          <div className="bg-[#F6E3E0] rounded-[36px] px-6 sm:px-14 py-12 sm:py-16 flex flex-wrap gap-8 items-center justify-between">
            <div className="flex-[1_1_440px] min-w-0">
              <h2 className="font-display text-[32px] sm:text-[44px] leading-[1.08] tracking-[-0.015em]">{liaisons("Et si nous commencions par ce que vous savez ?")}</h2>
              <p className="text-[17px] leading-relaxed text-[#4A3A50] mt-4">Les textes générés sont des propositions. Avec Essentiel, vous programmez vous-même chaque publication ; avec Pro, la validation avant publication est disponible et activée par défaut.{o.produit ? <> <Link href="/produit/methode" className="font-semibold text-[#9E3157] hover:underline">Comment l&apos;outil fonctionne →</Link></> : null}</p>
            </div>
            <Link href={JOIN_HREF} className={cta}>Valoriser mon expertise</Link>
          </div>
        </section>
      </div>
    </Shell>
  );
}

export async function generateMetadata() {
  return withSeo("/consultants-experts", metadataCode);
}
