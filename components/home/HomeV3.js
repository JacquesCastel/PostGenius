import Link from "next/link";
import Shell from "@/components/v2/Shell";
import JsonLd from "@/components/home/JsonLd";
import { JOIN_HREF, pick } from "@/lib/access";
import { BRAND_NAME } from "@/lib/brand";
import { E4 } from "@/lib/e4Page";
import { liaisons } from "@/lib/typo";
import { chargerOuvertures } from "@/lib/siteNavServer";
import { getTexts } from "@/lib/cms/texts";
import { ACCUEIL_DEFAULTS } from "@/lib/cms/accueil";
import { hasHtml, sanitizeHtml, stripHtml } from "@/lib/cms/html";

// Accueil de la refonte (lot S1). Servie seulement avec SITE_V2=1 ou en prévisualisation (lib/siteAccueil.js : accueilV3Ouvert).
// Progression : promesse, problématique, capital éditorial, trois univers, fonctionnement, singularité et contrôles, méthode et preuves, conversion.
// Textes : base rédactionnelle du brief de refonte, ajustable pendant les itérations. Chaque phrase décrit une capacité existante.
export const metadataV3 = {
  title: `${BRAND_NAME} — L'intelligence de communiquer`,
  description: `${BRAND_NAME}, un environnement de travail pour la communication éditoriale : mobilisez vos connaissances, vos expertises et vos convictions pour des prises de parole singulières et pertinentes.`,
  alternates: { canonical: "/" },
};

const KICK = "text-[13px] font-semibold uppercase tracking-[0.1em] text-[#C2456F]";
const H2 = "font-display text-[32px] sm:text-[44px] leading-[1.1] tracking-[-0.015em]";

// Texte modifiable : brut (React l'échappe) ou, s'il contient du HTML, nettoyé par la liste blanche de lib/cms/html.js (br, gras, italique, liens).
// ht : pour un titre, la typographie (liaisons insécables) s'applique au texte brut seulement : elle casserait un balisage.
const h = (t) => (hasHtml(t) ? <span dangerouslySetInnerHTML={{ __html: sanitizeHtml(t) }} /> : t);
const ht = (t) => (hasHtml(t) ? h(t) : liaisons(t));

// Structure des trois univers (ordre, cibles et pages liées) ; les textes viennent de lib/cms/accueil.js, modifiables dans l'administration.
const UNIVERS = [
  { n: "01", nom: "Expert", href: "/consultants-experts", cle: "consultants" },
  { n: "02", nom: "Agence", href: "/agences", cle: "agences" },
  { n: "03", nom: "Entreprise", href: "/entreprises", cle: "entreprises" },
];

export default async function HomeV3() {
  const o = await chargerOuvertures();
  const T = await getTexts("accueil", ACCUEIL_DEFAULTS); // textes par défaut du code, fusionnés avec ceux de l'administration
  const univers = UNIVERS.map((u, i) => ({ ...u, ...T.univers.items[i] }));
  const B = E4.conditions.find((c) => c.code === "B");
  const C = E4.conditions.find((c) => c.notre);
  const demo = o.demos ? "/demonstrations" : o.preuves ? "/preuves" : "/comment-ca-marche";
  const produit = o.produit ? "/produit" : "/fonctionnalites";
  const cta = "bg-[#C2456F] hover:bg-[#9E3157] text-white font-semibold px-7 py-3.5 rounded-full transition-colors";
  const foc = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E1F33]";
  const ctaSec = "border-[1.5px] border-[#C2456F] text-[#9E3157] hover:bg-[#F6E3E0] font-semibold px-7 py-3 rounded-full transition-colors";
  return (
    <Shell enteteVerre>
      <JsonLd />
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        {/* 1. Promesse */}
        <section className="pt-10 sm:pt-16 pb-14 sm:pb-20" data-testid="accueil-hero">
          <div className="grid gap-12 min-[860px]:grid-cols-2 min-[860px]:items-center">
            <div>
              <h1 className="font-display text-[clamp(40px,4.6vw,64px)] leading-[1.05] tracking-[-0.025em]">{ht(T.hero.titre)}</h1>
              <p className="mt-6 text-[19px] sm:text-[21px] leading-[1.55] text-[#4A3A50] max-w-[520px]" data-testid="accueil-intro">{h(T.hero.intro)}</p>
              <div className="mt-8 flex flex-wrap gap-3.5">
                <Link href={JOIN_HREF} className={`${cta} inline-flex items-center min-h-11 ${foc}`} data-testid="accueil-cta">{pick("Demander une invitation", "Démarrer gratuitement")}</Link>
                <Link href="/demonstrations" className={`${ctaSec} inline-flex items-center min-h-11 ${foc}`} data-testid="accueil-cta-demo">Voir une démonstration</Link>
              </div>
              <p className="mt-4 text-[15px] text-[#4A3A50]">{pick("Accès offert aux testeurs invités, sans carte bancaire.", "14 jours d\u2019essai, sans carte bancaire.")}</p>
            </div>
            <div className="relative pt-14 pb-5 min-[860px]:pt-16" data-testid="accueil-hero-visuel">
              <div aria-hidden="true" className="absolute left-0 top-0 w-[60%] h-[90%] -rotate-[5deg] rounded-[18px] bg-[#2E1F33] px-5 pt-3 text-[13px] font-semibold uppercase tracking-[0.08em] text-[#FCF8F5]">Étude de cas</div>
              <div aria-hidden="true" className="absolute right-0 top-2 w-[46%] h-[82%] rotate-[5deg] rounded-[18px] bg-[#C2456F] px-5 pt-3 text-right text-[13px] font-semibold uppercase tracking-[0.08em] text-white">Dictée</div>
              <div className="glass relative rounded-[24px] p-5 sm:p-6" data-testid="accueil-hero-carte">
                <div className="flex justify-between items-center gap-3 mb-4">
                  <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#4A3A50]">Brouillon de post</span>
                  <span className="text-xs font-semibold bg-[#F6E3E0] text-[#7A2342] px-3 py-1 rounded-full">Exemple fictif</span>
                </div>
                <p className="text-base leading-[1.65]">Après notre refonte du processus d&apos;accueil, le délai moyen est passé de 6 à 4 semaines, et <mark className="bg-[#FFD9A8] text-[#2E1F33] px-1.5 rounded-md font-semibold">37{"\u00A0"}%</mark> de nos nouveaux clients nous recommandent.</p>
                <div className="mt-4 flex gap-3 bg-[#FFF0DC] rounded-2xl px-4 py-3.5 text-sm leading-relaxed text-[#6B3500]">
                  <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" className="mt-0.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M10 3 L18 17 H2 Z" /><path d="M10 8v4" /><path d="M10 14.5v.01" /></svg>
                  <p style={{ maxWidth: "none" }}><strong>«{"\u00A0"}37{"\u00A0"}%{"\u00A0"}» n&apos;apparaît dans aucun de vos documents.</strong> Ajoutez la source, corrigez ou retirez.</p>
                </div>
                <div className="mt-3 flex gap-3 bg-[#E4F1E8] rounded-2xl px-4 py-3 text-sm leading-relaxed text-[#1C4A30]">
                  <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" className="mt-0.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="10" cy="10" r="8" /><path d="M6.5 10.5l2.4 2.4 4.6-5" /></svg>
                  <p style={{ maxWidth: "none" }}>«{"\u00A0"}de 6 à 4 semaines{"\u00A0"}» retrouvé dans votre étude de cas.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 3. Le capital éditorial */}
      <section className="bg-[#2E1F33] text-[#FCF8F5]" data-testid="accueil-capital">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-16 sm:py-24">
          <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-[#F2B7C9]">{h(T.capital.kicker)}</p>
          <h2 className="font-display text-[32px] sm:text-[44px] leading-[1.1] tracking-[-0.015em] mt-4 max-w-[820px]">{liaisons("Tout part de votre capital éditorial.")}</h2>
          <ul className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-3" data-testid="accueil-capital-colonnes">
            {[["Connaissances", "Ce que vous savez, documenté."], ["Identité éditoriale", "Votre voix, vos mots, vos partis pris."], ["Intentions", "À qui vous parlez, et pourquoi."]].map(([nom, texte]) => (
              <li key={nom} className="border-t border-white/25 pt-5 list-none">
                <h3 className="font-display text-[24px] leading-[1.15]">{nom}</h3>
                <p className="text-[16px] leading-relaxed text-[#E7DCEA] mt-2">{texte}</p>
              </li>
            ))}
          </ul>
          <p className="font-display text-[22px] sm:text-[30px] leading-[1.25] tracking-[-0.01em] mt-16 max-w-[960px]">
            {h(T.capital.definition)}
          </p>
          <p className="font-display italic text-[22px] sm:text-[28px] text-[#F2B7C9] mt-8">{h(T.capital.phrase)}</p>
          <ul className="mt-14 grid gap-x-12 gap-y-7 md:grid-cols-2 border-t border-white/15 pt-10">
            {T.capital.cadre.map(([sujet, suite]) => (
              <li key={sujet} className="font-display text-[26px] sm:text-[30px] leading-[1.15]"><span className="text-[#FCF8F5]">{h(sujet)}</span> <span className="text-[#C9B8CF]">{h(suite)}</span></li>
            ))}
          </ul>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        {/* 2. Problématique */}
        <section className="pt-20 sm:pt-28">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <p className={KICK}>{h(T.constat.kicker)}</p>
              <h2 className={`${H2} mt-3`}>{ht(T.constat.titre)}</h2>
            </div>
            <div className="text-[18px] leading-[1.7] text-[#4A3A50] space-y-5">
              {T.constat.paragraphes.map((p, i) => <p key={i}>{h(p)}</p>)}
            </div>
          </div>
        </section>
        {/* 3 bis. Bénéfices */}
        <section className="pt-20 sm:pt-28" data-testid="accueil-benefices">
          <p className={KICK}>{h(T.benefices.kicker)}</p>
          <h2 className={`${H2} mt-3 max-w-[820px]`}>{ht(T.benefices.titre)}</h2>
          <ul className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {T.benefices.items.map(([titre, texte]) => (
              <li key={titre} className="carte-centree bg-white border border-[#EFE4E0] rounded-3xl p-6 list-none" style={{ maxWidth: "none" }}>
                <h3 className="font-display text-[22px] leading-[1.2]">{ht(titre)}</h3>
                <p className="text-[15px] leading-relaxed text-[#4A3A50] mt-3">{h(texte)}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* 4. Les trois univers */}
        <section className="py-20 sm:py-28" data-testid="accueil-univers">
          <p className={KICK}>{h(T.univers.kicker)}</p>
          <h2 className={`${H2} mt-3 max-w-[760px]`}>{ht(T.univers.titre)}</h2>
          <div className="mt-12 border-t border-[#E8DCD8]">
            {univers.map((u) => (
              <article key={u.n} className="grid gap-6 lg:grid-cols-[110px_1fr_1.1fr] py-9 border-b border-[#E8DCD8]" data-testid={`univers-${u.nom.toLowerCase()}`}>
                <p className="font-display text-[56px] sm:text-[72px] leading-none text-[#C2456F]">{u.n}</p>
                <div>
                  <h3 className="font-display text-[30px] leading-none">{u.nom}</h3>
                  <p className="text-[15px] text-[#6B5A70] mt-3 max-w-[340px]">{h(u.public)}</p>
                  <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F] mt-4">{h(u.concept)}</p>
                </div>
                <div>
                  <p className="font-display italic text-[24px] sm:text-[28px] leading-[1.2] text-[#9E3157]">{ht(u.accroche)}</p>
                  <p className="text-[16px] leading-relaxed text-[#4A3A50] mt-4 max-w-[520px]">{h(u.texte)}</p>
                  {o[u.cle] && <p className="mt-4"><Link href={u.href} className="font-semibold text-[#9E3157] hover:text-[#7A2342]">{h(u.lien)} →</Link></p>}
                </div>
              </article>
            ))}
          </div>
          <p className="text-sm text-[#6B5A70] mt-6" style={{ maxWidth: "none" }} data-testid="univers-note">{h(T.univers.note)} <Link href="/tarifs" className="underline hover:text-[#9E3157]">tarifs</Link>.</p>
        </section>
      </div>

      {/* 5. Fonctionnement */}
      <section className="bg-white border-y border-[#EFE4E0]" data-testid="accueil-fonctionnement">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-20 sm:py-28">
          <p className={KICK}>{h(T.fonctionnement.kicker)}</p>
          <h2 className={`${H2} mt-3 max-w-[760px]`}>{ht(T.fonctionnement.titre)}</h2>
          <ol className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
            {T.fonctionnement.etapes.map(([nom, texte], i) => (
              <li key={nom} className="carte-centree border-t-2 border-[#2E1F33] pt-5">
                <p className="font-display text-[15px] text-[#C2456F]">0{i + 1}</p>
                <h3 className="font-display text-[26px] leading-[1.1] mt-2">{h(nom)}</h3>
                <p className="text-[15px] leading-relaxed text-[#4A3A50] mt-3">{h(texte)}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10"><Link href={o.produit ? "/produit/methode" : "/comment-ca-marche"} className="font-semibold text-[#9E3157] hover:text-[#7A2342]">{h(T.fonctionnement.lien)}</Link></p>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        {/* 6. Singularité, continuité éditoriale, contrôles */}
        <section className="py-20 sm:py-28" data-testid="accueil-controles">
          <div className="grid gap-12 lg:grid-cols-[1fr_1fr]">
            <div>
              <p className={KICK}>{h(T.singularite.kicker)}</p>
              <h2 className={`${H2} mt-3`}>{ht(T.singularite.titre)}</h2>
              <div className="text-[17px] leading-[1.7] text-[#4A3A50] mt-6 space-y-4 max-w-[540px]">
                {T.singularite.paragraphes.map((p, i) => <p key={i}>{h(p)}</p>)}
              </div>
              <p className={`${KICK} mt-12`}>{h(T.singularite.controlesKicker)}</p>
              <div className="text-[17px] leading-[1.7] text-[#4A3A50] mt-4 space-y-4 max-w-[540px]">
                {T.singularite.controles.map((p, i) => (
                  <p key={i}>{h(p)}{i === T.singularite.controles.length - 1 && <>{" "}<Link href="/scoring" className="font-semibold text-[#9E3157] hover:underline">{h(T.singularite.controlesLien)}</Link></>}</p>
                ))}
              </div>
            </div>
            <div className="bg-white border border-[#EFE4E0] rounded-[28px] p-6 sm:p-8 shadow-[0_18px_40px_rgba(46,31,51,0.08)] self-start" data-testid="accueil-exemple">
              <div className="flex justify-between items-center mb-4">
                <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#6B5A70]">Brouillon de post</span>
                <span className="text-xs font-semibold bg-[#F6E3E0] text-[#7A2342] px-3 py-1 rounded-full">Exemple fictif</span>
              </div>
              <p className="text-base leading-[1.65]">Après notre refonte du processus d&apos;accueil, le délai moyen est passé de 6 à 4 semaines, et <mark className="bg-[#FCE6D6] text-[#8A3B12] px-1.5 rounded-md font-semibold">37 %</mark> de nos nouveaux clients nous recommandent.</p>
              <div className="mt-4 bg-[#FCE6D6] rounded-2xl px-4 py-3.5 text-sm leading-relaxed text-[#6E2E0E]"><strong>« 37 % » n&apos;apparaît dans aucun de vos documents.</strong> Ajoutez la source, corrigez le chiffre ou retirez-le avant de publier.</div>
              <div className="mt-3 bg-[#DCE9DF] rounded-2xl px-4 py-3 text-sm leading-relaxed text-[#1F4030]">« de 6 à 4 semaines » retrouvé dans votre document d&apos;étude de cas.</div>
            </div>
          </div>
        </section>

        {/* 7. Méthode et preuves */}
        {(o.preuves || o.produit) && (
          <section className="pb-20 sm:pb-28" data-testid="accueil-preuves">
            <p className={KICK}>Méthode et preuves</p>
            <h2 className={`${H2} mt-3 max-w-[760px]`}>{liaisons("Ce que nous avons mesuré, et rien de plus.")}</h2>
            <div className="mt-10 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
              {o.preuves && (
                <div className="bg-white border border-[#EFE4E0] rounded-[28px] p-7 sm:p-9">
                  <span className="text-xs font-semibold bg-[#F6E3E0] text-[#7A2342] px-3 py-1 rounded-full">Test E4 · moteur historique · résultats du {E4.date}</span>
                  <h3 className="font-display text-[26px] sm:text-[30px] leading-[1.15] mt-4 mb-3">{liaisons("Une IA qui écrit votre post invente-t-elle des faits ?")}</h3>
                  <p className="text-base leading-relaxed text-[#4A3A50] mb-5">Dans notre test, un modèle généraliste a inventé ou déformé {B.moyenne} éléments par post même avec les faits fournis ; {BRAND_NAME}, {C.moyenne}. Mesuré sur le moteur historique, dans les conditions de novembre 2026 : dix sujets fictifs, un seul classeur. Un résultat indicatif, dont les limites sont exposées avec lui ; il ne mesure pas le contrôle des chiffres actuel.</p>
                  <Link href="/preuves/test-e4" className="font-semibold text-[#9E3157] hover:text-[#7A2342]">Lire le test et ses limites →</Link>
                </div>
              )}
              <div className="bg-[#F6E3E0] rounded-[28px] p-7 sm:p-9">
                <h3 className="font-display text-2xl mb-4">Ce que Vercéa fait, et ce qui reste à vous</h3>
                <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[15px] leading-relaxed text-[#4A3A50]">
                  <li>Vercéa vous aide à produire et à contrôler ; vous orientez, vous relisez et vous décidez.</li>
                  <li>Il ne prédit ni vues ni réactions, et ne garantit pas la conformité aux règles de LinkedIn.</li>
                  <li>Un chiffre non signalé n&apos;est pas un chiffre juste : relisez.</li>
                </ul>
                <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[15px] font-semibold">
                  {o.produit && <Link href="/produit/methode" className="text-[#9E3157] hover:text-[#7A2342]">La méthode →</Link>}
                  {o.preuves && <Link href="/preuves" className="text-[#9E3157] hover:text-[#7A2342]">Les preuves →</Link>}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* 7 bis. FAQ */}
        <section className="pb-20 sm:pb-28" data-testid="accueil-faq">
          <p className={KICK}>{h(T.faq.kicker)}</p>
          <h2 className={`${H2} mt-3`}>{ht(T.faq.titre)}</h2>
          <div className="mt-10 flex flex-col gap-3 max-w-[860px]">
            {T.faq.questions.map(([q, r]) => (
              <details key={q} className="bg-white border border-[#EFE4E0] rounded-[20px] px-6 py-5">
                <summary className="font-semibold text-[17px] leading-snug cursor-pointer">{h(q)}</summary>
                <p className="mt-3 text-base leading-[1.7] text-[#4A3A50]" style={{ maxWidth: "none" }}>{h(r)}</p>
              </details>
            ))}
          </div>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: T.faq.questions.map(([q, r]) => ({ "@type": "Question", name: stripHtml(q), acceptedAnswer: { "@type": "Answer", text: stripHtml(r) } })) }).replace(/</g, "\\u003c") }} />
        </section>

        {/* 8. Conversion */}
        <section className="pb-24" data-testid="accueil-conversion">
          <div className="bg-[#F6E3E0] rounded-[36px] px-6 sm:px-14 py-12 sm:py-16 flex flex-wrap gap-8 items-center justify-between">
            <div className="flex-[1_1_440px] min-w-0">
              <h2 className="font-display text-[34px] sm:text-[48px] leading-[1.08] tracking-[-0.015em]">{ht(T.conversion.titre)}</h2>
              <p className="text-[17px] leading-relaxed text-[#4A3A50] mt-4">{pick("Accès offert aux testeurs invités, sans carte bancaire. Tarifs prévus à l'ouverture publique.", "14 jours d'essai gratuit, sans carte bancaire.")}</p>
            </div>
            <div className="flex flex-wrap gap-3.5">
              <Link href={JOIN_HREF} className={cta}>{pick("Demander une invitation", "Démarrer gratuitement")}</Link>
              <Link href={demo} className={ctaSec}>Voir une démonstration</Link>
            </div>
          </div>
        </section>
      </div>
    </Shell>
  );
}
