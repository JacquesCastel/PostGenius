import Link from "next/link";
import Acc from "@/components/site/Accroche";
import Shell from "@/components/v2/Shell";
import JsonLd from "@/components/home/JsonLd";
import CapitalIllustration from "@/components/site/CapitalIllustration";
import { JOIN_HREF, pick } from "@/lib/access";
import { BRAND_NAME } from "@/lib/brand";
import { E4 } from "@/lib/e4Page";
import { liaisons } from "@/lib/typo";
import { chargerOuvertures } from "@/lib/siteNavServer";

// Accueil de la refonte (lot S1). Servie seulement avec SITE_V2=1 ou en prévisualisation (lib/siteAccueil.js : accueilV3Ouvert).
// Progression : promesse, problématique, capital éditorial, trois univers, fonctionnement, singularité et contrôles, méthode et preuves, conversion.
// Textes : base rédactionnelle du brief de refonte, ajustable pendant les itérations. Chaque phrase décrit une capacité existante.
export const metadataV3 = {
  title: `${BRAND_NAME} — Transformez vos connaissances en prises de parole`,
  description: `${BRAND_NAME}, un environnement de travail pour la communication éditoriale : mobilisez vos connaissances, vos expertises et vos convictions pour des prises de parole singulières et pertinentes.`,
  alternates: { canonical: "/" },
};

const KICK = "text-[13px] font-semibold uppercase tracking-[0.1em] text-[#C2456F]";
const H2 = "font-display text-[32px] sm:text-[44px] leading-[1.1] tracking-[-0.015em]";

const CADRE = [
  ["La communication", "est le métier."],
  ["L'intelligence", "est l'outil."],
  ["La connaissance", "est la matière première."],
  ["La pertinence", "est la valeur recherchée."],
];

const UNIVERS = [
  { n: "01", nom: "Expert", public: "Consultants, indépendants, experts et professionnels", concept: "Le capital intellectuel", accroche: "Votre expertise mérite d'être entendue.", texte: "Mobiliser ses connaissances, ses convictions et son expérience pour développer des prises de parole singulières.", href: "/consultants-experts", cle: "consultants", lien: "Découvrir le parcours Expert" },
  { n: "02", nom: "Agence", public: "Agences de communication et professionnels qui accompagnent plusieurs clients", concept: "Le capital éditorial client", accroche: "Faites de votre connaissance client le socle de chaque prise de parole.", texte: "Capitaliser sur ce que l'agence sait de ses clients, préserver leur singularité et structurer leur production éditoriale.", href: "/agences", cle: "agences", lien: "Découvrir l'univers Agence" },
  { n: "03", nom: "Entreprise", public: "Directions de la communication et organisations", concept: "Le capital de connaissances de l'organisation", accroche: "Faites parler les savoir-faire de votre organisation.", texte: "Valoriser les expertises et les connaissances internes dans les prises de parole de l'organisation. Programme pilote en cours de constitution.", href: "/entreprises", cle: "entreprises", lien: "Participer au programme pilote" },
];

const BENEFICES = [
  ["Trouvez l'inspiration dans ce que vous savez.", "Faites émerger des sujets et des angles à partir de vos connaissances et de vos expériences."],
  ["Affirmez votre singularité.", "Construisez des prises de parole nourries de votre regard, de votre identité et de vos convictions."],
  ["Capitalisez dans la durée.", "Enrichissez progressivement la connaissance qui nourrit votre communication."],
  ["Donnez de la continuité à vos prises de parole.", "Organisez vos sujets, vos campagnes et vos publications autour de votre ligne éditoriale."],
];

// Questions d'usage : chaque réponse décrit une capacité existante (voir docs/site-commercial/MATRICE_PROMESSES.md). Le même texte alimente les données structurées FAQPage.
const FAQ = [
  ["À qui s'adresse Vercéa ?", "Aux experts et consultants qui veulent donner une expression à leur expérience, aux agences de communication qui accompagnent plusieurs clients, et, dans le cadre d'un programme pilote, aux organisations qui souhaitent faire parler leurs savoir-faire."],
  ["Quelles connaissances puis-je mobiliser ?", "Des documents, des liens, des notes, ou quelques minutes de dictée. Rien n'est retenu sans votre accord, et l'enregistrement d'une dictée n'est pas conservé : seul le texte que vous gardez l'est."],
  ["Comment ma singularité est-elle préservée ?", "Votre profil de rédaction, vos mots à privilégier ou à éviter, vos consignes et vos publications passées guident chaque texte. Quand le copilote repère une habitude dans vos retouches, il vous la propose comme consigne : vous la validez ou non."],
  ["Quelles fonctions sont disponibles aujourd'hui ?", "La base de connaissances, le profil de rédaction, des recommandations de sujets avec leur angle et leur justification, la rédaction, deux contrôles (chiffres à vérifier et contrôle de forme), le calendrier, la programmation et le suivi. D'autres fonctions, comme la relecture indépendante, sont encore en test auprès de comptes sélectionnés."],
  ["Mes publications partent-elles sans que je les relise ?", "Avec les offres Pro et Agence, la validation avant publication est disponible et activée par défaut. Si vous désactivez cette validation, ou si vous activez vous-même le pilote automatique ou la publication autonome du copilote, des publications peuvent être programmées sans relecture préalable. La publication autonome n'est jamais proposée aux comptes clients d'une agence."],
  ["Quelles offres, et combien ça coûte ?", "Trois offres, Essentiel, Pro et Agence, détaillées avec leurs prix sur la page des tarifs. Expert, Agence et Entreprise décrivent des usages, pas des abonnements."],
];

const TEMPS = [
  ["Vous rassemblez", "Documents, liens, notes, ou quelques minutes de dictée : ce que vous savez entre dans votre base de connaissances. L'enregistrement d'une dictée n'est pas conservé, seul le texte que vous gardez l'est."],
  ["Vercéa propose", "À partir de votre profil et de vos sources, le copilote suggère des sujets et des angles, et rédige vos prises de parole à partir de ce que vous avez déposé."],
  ["Vous orientez", "Votre identité, vos mots à privilégier ou à éviter, vos consignes et vos publications passées guident la rédaction. Vous retouchez, vous décidez de ce qui est retenu."],
  ["Vous contrôlez", "Vercéa compare les chiffres de vos contenus aux informations fournies et signale les écarts détectés pour faciliter votre relecture. La validation avant envoi est disponible selon les offres. Rien ne remplace votre relecture."],
];

export default async function HomeV3() {
  const o = await chargerOuvertures();
  const B = E4.conditions.find((c) => c.code === "B");
  const C = E4.conditions.find((c) => c.notre);
  const demo = o.demos ? "/demonstrations" : o.preuves ? "/preuves" : "/comment-ca-marche";
  const produit = o.produit ? "/produit" : "/fonctionnalites";
  const cta = "bg-[#C2456F] hover:bg-[#9E3157] text-white font-semibold px-7 py-3.5 rounded-full transition-colors";
  const ctaSec = "border-[1.5px] border-[#C2456F] text-[#9E3157] hover:bg-[#F6E3E0] font-semibold px-7 py-3 rounded-full transition-colors";
  return (
    <Shell>
      <JsonLd />
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        {/* 1. Promesse */}
        <section className="pt-10 sm:pt-16 pb-6" data-testid="accueil-hero">
          <p className={KICK}>L&apos;intelligence de communiquer</p>
          <h1 className="font-display text-[36px] sm:text-[48px] lg:text-[60px] leading-[1.03] tracking-[-0.025em] mt-5 max-w-[980px]">{liaisons("Vous avez beaucoup plus à transmettre que vous ne l'imaginez.")}</h1>
          <div className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_1fr] items-end">
            <p className="text-[19px] sm:text-[21px] leading-[1.55] text-[#4A3A50] max-w-[640px]"><Acc>
              Vos connaissances, vos expertises, vos expériences et vos convictions sont autant de raisons de prendre la parole.
              <span className="block mt-4"><Acc>{BRAND_NAME} vous aide à révéler leur potentiel éditorial, à trouver les sujets qui font sens et à construire des prises de parole qui vous ressemblent.</Acc></span>
            </Acc></p>
            <div>
              <p className="text-[15px] text-[#6B5A70] mb-4">Votre environnement de travail pour penser, concevoir et piloter votre communication éditoriale.</p>
              <div className="flex flex-wrap gap-3.5">
                <Link href={produit} className={cta}>Découvrir {BRAND_NAME}</Link>
                <Link href={demo} className={ctaSec}>Voir une démonstration</Link>
              </div>
            </div>
          </div>
          <CapitalIllustration />
        </section>

        {/* 2. Problématique */}
        <section className="py-20 sm:py-28 border-t border-[#EFE4E0] mt-16">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <p className={KICK}>Le constat</p>
              <h2 className={`${H2} mt-3`}>{liaisons("Ce que vous savez est partout, sauf là où vous en avez besoin.")}</h2>
            </div>
            <div className="text-[18px] leading-[1.7] text-[#4A3A50] space-y-5">
              <p>Des études, des retours d&apos;expérience, des notes de réunion, des documents de travail, des convictions forgées au fil des missions : la matière existe.</p>
              <p>Elle reste dispersée entre les dossiers, les échanges et les mémoires, et l&apos;on prend rarement le temps de la mobiliser au moment de prendre la parole.</p>
            </div>
          </div>
        </section>
      </div>

      {/* 3. Le capital éditorial */}
      <section className="bg-[#2E1F33] text-[#FCF8F5]" data-testid="accueil-capital">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-20 sm:py-28">
          <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-[#F2B7C9]">Le capital éditorial</p>
          <p className="font-display text-[28px] sm:text-[40px] leading-[1.2] tracking-[-0.01em] mt-5 max-w-[960px]">
            L&apos;ensemble des connaissances, expertises, expériences, convictions, documents et ressources qu&apos;un professionnel peut mobiliser dans sa communication.
          </p>
          <p className="font-display italic text-[22px] sm:text-[28px] text-[#F2B7C9] mt-8">Bien communiquer commence par bien comprendre.</p>
          <ul className="mt-14 grid gap-x-12 gap-y-7 md:grid-cols-2 border-t border-white/15 pt-10">
            {CADRE.map(([sujet, suite]) => (
              <li key={sujet} className="font-display text-[26px] sm:text-[30px] leading-[1.15]"><span className="text-[#FCF8F5]">{sujet}</span> <span className="text-[#C9B8CF]">{suite}</span></li>
            ))}
          </ul>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        {/* 3 bis. Bénéfices */}
        <section className="pt-20 sm:pt-28" data-testid="accueil-benefices">
          <p className={KICK}>Ce que Vercéa vous apporte</p>
          <h2 className={`${H2} mt-3 max-w-[820px]`}>{liaisons("Ne cherchez plus seulement quoi publier. Découvrez ce que vous avez à dire.")}</h2>
          <ul className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {BENEFICES.map(([titre, texte]) => (
              <li key={titre} className="carte-centree bg-white border border-[#EFE4E0] rounded-3xl p-6 list-none" style={{ maxWidth: "none" }}>
                <h3 className="font-display text-[22px] leading-[1.2]">{liaisons(titre)}</h3>
                <p className="text-[15px] leading-relaxed text-[#4A3A50] mt-3">{texte}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* 4. Les trois univers */}
        <section className="py-20 sm:py-28" data-testid="accueil-univers">
          <p className={KICK}>Pour qui</p>
          <h2 className={`${H2} mt-3 max-w-[760px]`}>{liaisons("Trois univers professionnels, un même point de départ : ce que vous savez.")}</h2>
          <div className="mt-12 border-t border-[#E8DCD8]">
            {UNIVERS.map((u) => (
              <article key={u.n} className="grid gap-6 lg:grid-cols-[110px_1fr_1.1fr] py-9 border-b border-[#E8DCD8]" data-testid={`univers-${u.nom.toLowerCase()}`}>
                <p className="font-display text-[56px] sm:text-[72px] leading-none text-[#C2456F]">{u.n}</p>
                <div>
                  <h3 className="font-display text-[30px] leading-none">{u.nom}</h3>
                  <p className="text-[15px] text-[#6B5A70] mt-3 max-w-[340px]">{u.public}</p>
                  <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F] mt-4">{u.concept}</p>
                </div>
                <div>
                  <p className="font-display italic text-[24px] sm:text-[28px] leading-[1.2] text-[#9E3157]">{liaisons(u.accroche)}</p>
                  <p className="text-[16px] leading-relaxed text-[#4A3A50] mt-4 max-w-[520px]">{u.texte}</p>
                  {o[u.cle] && <p className="mt-4"><Link href={u.href} className="font-semibold text-[#9E3157] hover:text-[#7A2342]">{u.lien} →</Link></p>}
                </div>
              </article>
            ))}
          </div>
          <p className="text-sm text-[#6B5A70] mt-6">Expert, Agence et Entreprise sont des univers professionnels, pas des abonnements : les offres sont détaillées sur la page des <Link href="/tarifs" className="underline hover:text-[#9E3157]">tarifs</Link>.</p>
        </section>
      </div>

      {/* 5. Fonctionnement */}
      <section className="bg-white border-y border-[#EFE4E0]" data-testid="accueil-fonctionnement">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-20 sm:py-28">
          <p className={KICK}>Comment {BRAND_NAME} travaille</p>
          <h2 className={`${H2} mt-3 max-w-[760px]`}>{liaisons("Vous gardez la main, de la connaissance à la publication.")}</h2>
          <ol className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
            {TEMPS.map(([nom, texte], i) => (
              <li key={nom} className="carte-centree border-t-2 border-[#2E1F33] pt-5">
                <p className="font-display text-[15px] text-[#C2456F]">0{i + 1}</p>
                <h3 className="font-display text-[26px] leading-[1.1] mt-2">{nom}</h3>
                <p className="text-[15px] leading-relaxed text-[#4A3A50] mt-3">{texte}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10"><Link href={o.produit ? "/produit/methode" : "/comment-ca-marche"} className="font-semibold text-[#9E3157] hover:text-[#7A2342]">Voir le détail, étape par étape →</Link></p>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        {/* 6. Singularité, continuité éditoriale, contrôles */}
        <section className="py-20 sm:py-28" data-testid="accueil-controles">
          <div className="grid gap-12 lg:grid-cols-[1fr_1fr]">
            <div>
              <p className={KICK}>Singularité et continuité</p>
              <h2 className={`${H2} mt-3`}>{liaisons("Des prises de parole qui vous ressemblent, d'une fois sur l'autre.")}</h2>
              <div className="text-[17px] leading-[1.7] text-[#4A3A50] mt-6 space-y-4 max-w-[540px]">
                <p>Vos mots à privilégier ou à éviter, vos publications passées et vos consignes guident la rédaction : le texte part de vous, pas d&apos;un modèle générique.</p>
                <p>Ce que vous corrigez compte. Quand le copilote repère une habitude dans vos retouches, il vous la propose comme consigne, que vous validez ou non.</p>
              </div>
              <p className={`${KICK} mt-12`}>Des contrôles à chaque prise de parole</p>
              <div className="text-[17px] leading-[1.7] text-[#4A3A50] mt-4 space-y-4 max-w-[540px]">
                <p>Le contrôle compare les chiffres du texte aux informations fournies et signale les écarts détectés. Il ne prouve pas qu&apos;un chiffre est juste : il vous désigne ce qu&apos;il faut regarder.</p>
                <p>Le contrôle de forme note l&apos;accroche, la longueur, l&apos;aération et l&apos;appel à l&apos;action selon des règles fixes. Ce n&apos;est pas une prévision de vues. <Link href="/scoring" className="font-semibold text-[#9E3157] hover:underline">Voir les critères →</Link></p>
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
          <p className={KICK}>Questions fréquentes</p>
          <h2 className={`${H2} mt-3`}>{liaisons("Ce que l'on nous demande avant de commencer.")}</h2>
          <div className="mt-10 flex flex-col gap-3 max-w-[860px]">
            {FAQ.map(([q, r]) => (
              <details key={q} className="bg-white border border-[#EFE4E0] rounded-[20px] px-6 py-5">
                <summary className="font-semibold text-[17px] leading-snug cursor-pointer">{q}</summary>
                <p className="mt-3 text-base leading-[1.7] text-[#4A3A50]" style={{ maxWidth: "none" }}>{r}</p>
              </details>
            ))}
          </div>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })) }).replace(/</g, "\\u003c") }} />
        </section>

        {/* 8. Conversion */}
        <section className="pb-24" data-testid="accueil-conversion">
          <div className="bg-[#F6E3E0] rounded-[36px] px-6 sm:px-14 py-12 sm:py-16 flex flex-wrap gap-8 items-center justify-between">
            <div className="flex-[1_1_440px] min-w-0">
              <h2 className="font-display text-[34px] sm:text-[48px] leading-[1.08] tracking-[-0.015em]">{liaisons("Et si nous commencions par ce que vous savez ?")}</h2>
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
