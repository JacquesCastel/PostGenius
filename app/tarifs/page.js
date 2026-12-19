import { withSeo } from "@/lib/cms/seo";
import Link from "next/link";
import Acc from "@/components/site/Accroche";
import { Check, Minus, ChevronRight } from "lucide-react";
import { getLanding } from "@/lib/landing";
import { PLANS, PLAN_IDS, entrepriseEnVente, yearlyPrice } from "@/lib/plans";
import { COMPARE } from "@/lib/planFeatures";
import Shell from "@/components/v2/Shell";
import PricingCards from "@/components/PricingCards";
import { JOIN_HREF, BETA, pick } from "@/lib/access";
import { entreprisesOuvert } from "@/lib/siteNouvellesPages";
import { liaisons } from "@/lib/typo";
import { produitOuvert } from "@/lib/siteProduit";
import { agencesOuvert } from "@/lib/siteAgences";
import { siteV2Actif } from "@/lib/sitePreview";
import { OFFRES_TEXTE, FAQ_TARIFS } from "@/lib/tarifsTexte";

export const dynamic = "force-dynamic";

const metadataAvant = {
  title: "Tarifs — Vercéa",
  description:
    "Trois offres pour des posts LinkedIn écrits à partir de votre matière : Essentiel, Pro et Agence. " + pick("Accès sur invitation pendant la bêta fermée.", "14 jours d'essai gratuit, sans carte bancaire."),
  alternates: { canonical: "/tarifs" },
};

// Descripteurs de la refonte (offres, prix et quotas inchangés).
const DESC_V2 = {
  essentiel: "Donnez une expression régulière à votre expertise.",
  pro: "Développez et pilotez votre communication éditoriale.",
  agence: "Capitalisez sur vos connaissances clients et organisez votre production.",
};

async function metadataCode() {
  if (!siteV2Actif()) return metadataAvant;
  return {
    ...metadataAvant,
    description: "Trois offres pour votre communication éditoriale : Essentiel, Pro et Agence. " + pick("Accès sur invitation pendant la bêta fermée.", "14 jours d'essai gratuit, sans carte bancaire."),
  };
}

function Cell({ v }) {
  if (v === true) return <Check size={18} className="text-[#C2456F] mx-auto" />;
  if (v === false) return <Minus size={16} className="text-[#C9BBC4] mx-auto" />;
  return <span className="font-semibold">{v}</span>;
}

export default async function TarifsPage() {
  const { plans } = await getLanding();
  // Prix/textes éditables (getLanding) indexés par id de plan
  const cardByName = Object.fromEntries(plans.map((p) => [p.name.toLowerCase(), p]));

  // Nouveau style (v2) : mêmes offres, mêmes prix, mêmes textes et même comparatif ; seule la mise en forme change.
  return (
    <Shell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-24">
        <div className="entete-centre" data-testid="tarifs-entete">
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F]">Tarifs</p>
          <h1 className="font-display text-[38px] sm:text-[54px] leading-[1.06] tracking-[-0.02em] mt-3">{liaisons("Une offre pour chaque ambition")}</h1>
          <p className={`text-[19px] leading-relaxed text-[#4A3A50] mt-5 max-w-2xl mx-auto`}><Acc actif={siteV2Actif()}>
            {pick("Pendant la bêta fermée, l'accès est offert aux testeurs invités, sans carte bancaire. Tarifs prévus à l'ouverture publique.", "Essayez Vercéa 14 jours gratuitement, sur tous les plans, sans carte bancaire. Sans engagement, résiliable à tout moment.")}
          </Acc></p>
          <p className={`text-[15px] leading-relaxed text-[#6B5A70] mt-3 max-w-2xl mx-auto`}>
            Les offres de Vercéa se distinguent par le volume de posts et de sources que vous pouvez déposer, et par les outils autour : campagnes, veille, pages entreprise, équipe.
          </p>
          {agencesOuvert() && <p className="mt-4 text-[16px] text-[#4A3A50]" data-testid="tarifs-agences">Vous gérez les publications de plusieurs clients ? <Link href="/agences" className="font-semibold text-[#9E3157] hover:text-[#7A2342]">Découvrir l&apos;offre pour les agences</Link></p>}
          {produitOuvert() && <p className="mt-2 text-[16px] text-[#4A3A50]">Avant de choisir : <Link href="/produit/methode" className="font-semibold text-[#9E3157] hover:text-[#7A2342]">comment l&apos;outil fonctionne, étape par étape →</Link></p>}
        </div>

        {siteV2Actif() && (
          <section className="mt-10 max-w-[960px] mx-auto text-center" data-testid="tarifs-univers">
            <h2 className="font-display text-[26px] sm:text-[30px]">{liaisons("Quelle offre pour quel univers ?")}</h2>
            <ul className="mt-5 grid gap-4 md:grid-cols-3">
              <li className="carte-centree bg-white border border-[#EFE4E0] rounded-3xl p-5 list-none" style={{ maxWidth: "none" }}><strong className="block text-[16px]">Expert</strong><span className="block text-[15px] leading-relaxed text-[#4A3A50] mt-1.5">Essentiel pour démarrer, Pro pour les campagnes, la veille et le contrôle de forme. <Link href="/consultants-experts" className="font-semibold text-[#9E3157]">Voir l&apos;univers Expert</Link></span></li>
              <li className="carte-centree bg-white border border-[#EFE4E0] rounded-3xl p-5 list-none" style={{ maxWidth: "none" }}><strong className="block text-[16px]">Agence</strong><span className="block text-[15px] leading-relaxed text-[#4A3A50] mt-1.5">L&apos;offre Agence : un espace par client, une équipe, la validation client. <Link href="/agences" className="font-semibold text-[#9E3157]">Voir l&apos;univers Agence</Link></span></li>
              <li className="carte-centree bg-white border border-[#EFE4E0] rounded-3xl p-5 list-none" style={{ maxWidth: "none" }}><strong className="block text-[16px]">Entreprise</strong><span className="block text-[15px] leading-relaxed text-[#4A3A50] mt-1.5">Pas d&apos;offre tarifée à ce jour : un programme pilote. <Link href="/entreprises" className="font-semibold text-[#9E3157]">Participer au pilote</Link></span></li>
            </ul>
            <p className="text-[13px] text-[#6B5A70] mt-3 mx-auto">Les univers ne sont pas des abonnements : ils décrivent des usages. Les offres et les prix sont ceux ci-dessous.</p>
          </section>
        )}

        {/* Cartes d'offres avec bascule mensuel / annuel */}
        <PricingCards
          variant="v2"
          masquerBadge={siteV2Actif()}
          plans={PLAN_IDS.map((id) => {
            const plan = PLANS[id];
            const card = cardByName[id] || {};
            return {
              id,
              name: card.name || plan.name,
              price: card.price ?? plan.price,
              desc: (siteV2Actif() && DESC_V2[id]) || card.desc || "",
              highlight: card.highlight ?? id === "pro",
            };
          })}
        />

        {/* Offre Entreprise : visible seulement quand l'achat en ligne est ouvert (ENTREPRISE_EN_VENTE=1) */}
        {entrepriseEnVente() && (
          <section className="mt-10 bg-white border border-[#EFE4E0] rounded-[28px] p-7 sm:p-8 flex flex-wrap items-center justify-between gap-6" data-testid="tarifs-entreprise">
            <div className="min-w-0 max-w-[620px]">
              <h3 className="font-bold text-lg">{PLANS.entreprise.name}</h3>
              <p className="text-[15px] text-[#4A3A50] mt-1.5 leading-relaxed">Pour une équipe qui prépare, valide et publie ensemble : {PLANS.entreprise.users} utilisateurs avec rôles, {PLANS.entreprise.clients} pages LinkedIn, circuit de validation, double authentification, journal d&apos;activité et tableau de bord. Places en plus sur demande dans l&apos;application.</p>
              {entreprisesOuvert() && <p className="mt-2"><Link href="/entreprises" className="text-[14px] font-semibold text-[#9E3157] underline">Voir le détail de l&apos;offre →</Link></p>}
            </div>
            <div className="flex flex-col items-center">
              <p><span className="text-4xl font-extrabold">{PLANS.entreprise.price} €</span><span className="text-[#6B5A70] text-sm"> /mois HT</span></p>
              <p className="text-xs text-[#9E3157] font-medium mt-1">ou {yearlyPrice(PLANS.entreprise.price)} € /an HT</p>
              <Link href={BETA ? "/beta" : "/app?plan=entreprise"} className="mt-4 block font-semibold px-6 py-3 rounded-full border-[1.5px] border-[#C2456F] text-[#9E3157] hover:bg-[#F6E3E0] transition-colors">{pick("Demander une invitation", "Commencer l'essai")}</Link>
            </div>
          </section>
        )}

        {/* Comparatif détaillé */}
        <div className="mt-20">
          <h2 className={`font-display text-[30px] sm:text-[40px] tracking-[-0.015em] ${siteV2Actif() ? "" : "text-center"}`}>{liaisons("Comparer les offres en détail")}</h2>
          <div className="mt-8 bg-white rounded-[28px] border border-[#EFE4E0] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[640px]">
                <thead>
                  <tr className="border-b border-[#EFE4E0] bg-[#F6E3E0]">
                    <th className="text-left p-4 font-semibold text-[#4A3A50]">Fonctionnalité</th>
                    {PLAN_IDS.map((id) => (
                      <th key={id} className="p-4 text-center">
                        <span className={`font-bold ${id === "pro" ? "text-[#9E3157]" : "text-[#2E1F33]"}`}>{PLANS[id].name}</span>
                        <span className="block text-xs text-[#6B5A70] font-normal">{PLANS[id].price} €/mois</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1E8E4]">
                  {COMPARE.filter((row) => !(siteV2Actif() && /^Interactions LinkedIn/.test(row.label))).map((row) => (
                    <tr key={row.label}>
                      <td className="p-4 text-[#2E1F33]">{row.label}</td>
                      {PLAN_IDS.map((id) => (
                        <td key={id} className="p-4 text-center text-[#2E1F33]">
                          <Cell v={row.value(PLANS[id])} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className={`text-xs text-[#6B5A70] mt-4 ${siteV2Actif() ? "" : "text-center"}`}>
            * « Illimité » s'entend dans le cadre d'un usage individuel raisonnable.
          </p>
        </div>


        {/* Ce que comprend chaque offre, en toutes lettres : le tableau ci-dessus n'est pas lisible par un robot (cases à cocher) */}
        <section className="mt-16" data-testid="tarifs-en-clair">
          <h2 className={`font-display text-[30px] sm:text-[40px] tracking-[-0.015em] ${siteV2Actif() ? "" : "text-center"}`}>{liaisons("Ce que comprend chaque offre")}</h2>
          <p className={`text-[15px] text-[#6B5A70] mt-3 ${siteV2Actif() ? "" : "text-center"}`}>Prix hors taxes, par mois. Les mêmes informations que dans le tableau, écrites en toutes lettres.</p>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {OFFRES_TEXTE.map((o) => (
              <div key={o.id} className="bg-white border border-[#EFE4E0] rounded-3xl p-6">
                <h3 className="font-semibold text-xl">{o.nom} <span className="text-[#6B5A70] font-normal text-[16px]">· {o.prix} € HT par mois</span></h3>
                <ul className="list-disc pl-5 mt-3 flex flex-col gap-1.5 text-[15px] leading-relaxed text-[#4A3A50]">{o.inclus.map((t) => <li key={t}>{t}</li>)}</ul>
                {o.absent.length > 0 && <p className="mt-3 text-[14px] text-[#6B5A70]"><strong>Non inclus :</strong> {o.absent.join(", ")}.</p>}
              </div>
            ))}
          </div>
        </section>

        <section className="mt-16" data-testid="tarifs-faq">
          <h2 className={`font-display text-[30px] sm:text-[40px] tracking-[-0.015em] ${siteV2Actif() ? "" : "text-center"}`}>{liaisons("Questions sur les tarifs")}</h2>
          <div className="mt-8 flex flex-col gap-4 max-w-[860px]">
            {FAQ_TARIFS.map(([q, r]) => (
              <div key={q} className="bg-white border border-[#EFE4E0] rounded-3xl p-6">
                <h3 className="font-semibold text-[17px] mb-2">{q}</h3>
                <p className="text-[15px] leading-relaxed text-[#4A3A50]">{r}</p>
              </div>
            ))}
          </div>
        </section>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "FAQPage", mainEntity: FAQ_TARIFS.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })) },
            { "@type": "SoftwareApplication", name: "Vercéa", applicationCategory: "BusinessApplication", operatingSystem: "Web", inLanguage: "fr",
              offers: OFFRES_TEXTE.map((o) => ({ "@type": "Offer", name: o.nom, price: String(o.prix), priceCurrency: "EUR", description: o.inclus.join(" ; ") })) },
          ],
        }).replace(/</g, "\\u003c") }} />

        {/* CTA contact en bas */}
        <div className="mt-16 rounded-[32px] bg-[#F6E3E0] px-6 sm:px-12 py-10 sm:py-12 flex flex-wrap items-center justify-between gap-6">
          <div className="flex-[1_1_380px] min-w-0">
            <h2 className="font-display text-[28px] sm:text-[34px] leading-[1.12]">{liaisons("Une question sur l'offre qu'il vous faut ?")}</h2>
            <p className="text-[17px] leading-relaxed text-[#4A3A50] mt-3">Parlons de votre cas. {pick("On vous aide à choisir — ou demandez une invitation à la bêta.", "On vous aide à choisir — ou démarrez l'essai gratuit dès maintenant.")}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link href="/contact" className="inline-flex items-center justify-center bg-[#C2456F] hover:bg-[#9E3157] text-white font-semibold px-7 py-3.5 rounded-full transition-colors">
              Nous contacter
            </Link>
            <Link href={JOIN_HREF} className="inline-flex items-center justify-center gap-2 border-[1.5px] border-[#C2456F] text-[#9E3157] hover:bg-white font-semibold px-7 py-3 rounded-full transition-colors">
              {pick("Rejoindre la bêta", "Démarrer l'essai gratuit")} <ChevronRight size={17} />
            </Link>
          </div>
        </div>
      </div>
    </Shell>
  );
}

export async function generateMetadata() {
  return withSeo("/tarifs", await metadataCode());
}
