import Link from "next/link";
import Acc from "@/components/site/Accroche";
import Shell from "@/components/v2/Shell";
import HeroPourQui, { Visuel, Ligne } from "@/components/site/HeroPourQui";
import SousNavProduit from "@/components/v2/SousNavProduit";
import { BRAND_NAME } from "@/lib/brand";
import { JOIN_HREF, pick } from "@/lib/access";
import { MOTS } from "@/lib/produitPages";
import { liaisons } from "@/lib/typo";
import { chargerOuvertures } from "@/lib/siteNavServer";

// Page Produit de la refonte (lot S4) : cinq pôles de la communication éditoriale. Servie par /produit quand le nouveau site est actif ; sinon la page d'avant reste servie.
// Chaque pôle commence par sa valeur de travail, puis ce que l'outil fait aujourd'hui. Rien de ce qui n'existe pas n'est présenté comme disponible (voir « Ce que Vercéa ne fait pas encore »).
// Aucune fonction désactivée n'est citée (scripts/promesses-desactivees.test.mjs).
export const metadataProduitV3 = {
  title: `Produit — ${BRAND_NAME}`,
  description: `Un environnement de travail pour la communication éditoriale : connaissance, orientation, conception, production et contrôle, pilotage. Cinq pôles qui partent de ce que vous savez.`,
  alternates: { canonical: "/produit" },
};

const KICK = "text-[13px] font-semibold uppercase tracking-[0.1em] text-[#C2456F]";
const H2 = "font-display text-[32px] sm:text-[44px] leading-[1.1] tracking-[-0.015em]";
const OFFRE_PRO = "Pro et Agence";

const POLES = [
  { id: "connaissance", n: "1", nom: "Connaissance", valeur: "Mobiliser ce que vous savez.",
    texte: "Tout part de ce que vous savez. Vous réunissez la matière une fois ; elle sert ensuite à chaque prise de parole.",
    points: [
      "Une base de connaissances : documents, liens, notes. Rien n'est retenu sans votre clic.",
      "La dictée vocale : l'enregistrement n'est pas conservé, seul le texte que vous gardez l'est.",
      "Un profil de rédaction : activité, cible, ton, mots à privilégier ou à éviter.",
      ["Seconde vie d'un contenu : un article ou un webinaire devient une série de prises de parole.", OFFRE_PRO],
    ] },
  { id: "orientation", n: "2", nom: "Orientation éditoriale", valeur: "Identifier les sujets qui méritent une prise de parole.",
    texte: "Le copilote éditorial propose des sujets à partir de votre matière. Chaque proposition vient avec son angle et la raison de sa pertinence : vous jugez, vous choisissez.",
    points: [
      "Des recommandations de sujets, chacune avec son angle et sa justification.",
      "Des piliers éditoriaux, pour tenir une ligne dans la durée.",
      "Des propositions qui s'affinent selon vos choix.",
      ["Une veille connectée, pour nourrir les orientations.", OFFRE_PRO],
    ] },
  { id: "conception", n: "3", nom: "Conception", valeur: "Donner une cohérence à vos contenus.",
    texte: "Une campagne donne une direction : vous validez l'intention et un exemple, avant de décliner.",
    points: [
      ["Campagnes guidées : une série cohérente, validée sur un exemple.", OFFRE_PRO],
      "Plusieurs variantes d'un même texte, pour choisir plutôt que subir.",
      "Un plan de tournage et un téléprompteur quand le sujet se prête à la vidéo.",
    ] },
  { id: "production", n: "4", nom: "Production et contrôle", valeur: "Exprimer votre singularité et maîtriser vos contenus.",
    texte: "La rédaction s'appuie sur vos sources et sur votre profil. Deux contrôles complètent votre relecture : l'un sur le fond, l'autre sur la forme.",
    points: [
      `Rédaction à votre voix, en ${MOTS.langues.toLowerCase()} langues, à relire avant utilisation.`,
      "Retouche, variantes et réécriture ciblée de l'accroche, du corps ou de la signature.",
      "Des visuels avec le texte : images générées par IA (offres Pro et Agence), carrousels publiés en document PDF, script et plan de tournage pour la vidéo.",
      "Chiffres à vérifier : les chiffres du texte sont comparés à vos informations et les écarts détectés sont signalés. Indicatif, ne remplace pas votre relecture.",
      [`Contrôle de forme : une note sur 100 sur sept critères à règles fixes. Il note la mise en forme, pas la pertinence.`, OFFRE_PRO],
    ] },
  { id: "pilotage", n: "5", nom: "Pilotage", valeur: "Organiser et inscrire votre communication dans la durée.",
    texte: "Vous gardez la main de bout en bout : validation avant envoi si vous la voulez, résultats lus avec leurs limites.",
    points: [
      ["Calendrier et kanban ; validation de chaque publication avant envoi.", OFFRE_PRO],
      "Publication sur votre profil avec l'autorisation OAuth de LinkedIn : aucun mot de passe LinkedIn ne nous est confié.",
      "Commentaires et réactions de chaque post publié, progression par campagne.",
      `Le coach compare vos posts à votre médiane, avec le nombre de posts et un niveau de confiance. Avant ${MOTS.seuilCoach} posts mesurés, il ne dit rien plutôt que d'inventer.`,
      ["Vos clients valident depuis un lien privé, sans compte ; rapport mensuel partageable.", "Offre Agence"],
    ] },
];

// Assistants externes : périmètre vérifié (lib/planFeatures.js : « Accès par assistant IA », offres Pro et Agence ; outils MCP : lecture du profil, des posts, du planning, des résultats et des conseils du coach ; création de brouillons ; ajout de sources ; aucune programmation ni publication).
const COMPLEMENT = [
  "Depuis un assistant IA (Claude, ChatGPT avec Codex, Claude Code, Cursor), vous pouvez consulter votre profil, vos posts, votre planning et vos résultats, ajouter une source et préparer des brouillons.",
  "Un assistant externe ne peut ni programmer ni publier : il prépare des brouillons que vous retrouvez dans Vercéa. L'accès se retire en un clic, avec effet immédiat.",
];

const PAS_ENCORE = [
  "Un diagnostic automatique de votre communication existante.",
  "Une construction de stratégie éditoriale clé en main : l'orientation reste une aide à la décision, pas un plan imposé.",
  "Une prévision de vues, de portée ou de résultats : ni le contrôle de forme ni le coach n'en font.",
  "Un assistant externe qui programme ou publie à votre place : il peut seulement préparer des brouillons.",
];

function Pastille({ children }) {
  return <span className="inline-block ml-1.5 align-middle text-[11px] font-semibold bg-[#F6E3E0] text-[#7A2342] px-2.5 py-0.5 rounded-full">{children}</span>;
}

export default async function ProduitV3() {
  const ouvertures = await chargerOuvertures();
  return (
    <Shell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-24" data-testid="produit-v3">
        <SousNavProduit courante="/produit" />
        <HeroPourQui
          testid="produit-hero"
          kicker="Produit"
          titre={liaisons("Un environnement de travail pour la communication éditoriale.")}
          intro={<p style={{ maxWidth: "none" }}><Acc>
            De la connaissance à la prise de parole, {BRAND_NAME} réunit dans un même environnement les ressources et les outils nécessaires à votre travail éditorial. Vous apportez votre expertise, votre regard et vos intentions. {BRAND_NAME} vous accompagne dans leur expression.
          </Acc></p>}
          visuel={
            <Visuel testid="produit-hero-visuel" arriere="Documents" avant="Dictée" entete="Du document au post">
              <ul className="flex flex-col gap-2.5" style={{ maxWidth: "none" }}>
                <Ligne titre="Note de mission" etat="Source retrouvée" ton="ok" />
                <Ligne titre="Brouillon à votre voix" etat="À relire" ton="neutre" />
                <Ligne titre="Chiffre « 37 % »" etat="Absent de vos sources" ton="attente" />
              </ul>
            </Visuel>
          }
        />

        <nav aria-label="Les cinq pôles" className="mt-10">
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {POLES.map((p) => (
              <li key={p.id}>
                <a href={`#${p.id}`} className="flex h-full gap-3 items-start bg-white border border-[#EFE4E0] rounded-2xl p-4 no-underline text-[#2E1F33] hover:shadow-md transition-shadow">
                  <span className="flex-none w-8 h-8 rounded-full bg-[#F6E3E0] text-[#7A2342] font-display text-lg flex items-center justify-center">{p.n}</span>
                  <span className="text-[15px] font-semibold leading-snug">{p.nom}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-14 flex flex-col gap-6">
          {POLES.map((p) => (
            <section key={p.id} id={p.id} data-pole={p.id} className="scroll-mt-24 bg-white border border-[#EFE4E0] rounded-[28px] p-7 sm:p-10 grid gap-8 lg:grid-cols-[1fr_1.15fr]">
              <div className="min-w-0">
                <p className={KICK}>Pôle {p.n}</p>
                <h2 className={`${H2} mt-2`}>{liaisons(p.nom)}</h2>
                <p className="font-display italic text-[22px] leading-snug text-[#9E3157] mt-4">{liaisons(p.valeur)}</p>
                <p className="text-[16px] leading-relaxed text-[#4A3A50] mt-4">{p.texte}</p>
              </div>
              <ul className="min-w-0 list-disc pl-5 flex flex-col gap-3 text-[15px] leading-relaxed text-[#4A3A50] self-center">
                {p.points.map((pt) => Array.isArray(pt)
                  ? <li key={pt[0]} style={{ maxWidth: "none" }}>{pt[0]}<Pastille>{pt[1]}</Pastille></li>
                  : <li key={pt} style={{ maxWidth: "none" }}>{pt}</li>)}
              </ul>
            </section>
          ))}
        </div>

        <section className="mt-6 bg-white border border-[#EFE4E0] rounded-[28px] p-7 sm:p-9" data-testid="produit-complement">
          <p className={KICK}>Capacité complémentaire</p>
          <h2 className="font-display text-[26px] sm:text-[30px] leading-[1.15] mt-2 mb-4">{liaisons("Travailler depuis votre assistant IA")}<Pastille>{OFFRE_PRO}</Pastille></h2>
          <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[16px] leading-relaxed text-[#4A3A50]">
            {COMPLEMENT.map((l) => <li key={l} style={{ maxWidth: "none" }}>{l}</li>)}
          </ul>
        </section>

        <section className="mt-14 bg-[#FCE6D6] rounded-[28px] p-7 sm:p-9" data-testid="produit-pas-encore">
          <h2 className="font-display text-[28px] mb-4 text-[#2E1F33]">{liaisons("Ce que Vercéa ne fait pas (ou pas encore)")}</h2>
          <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[16px] leading-relaxed text-[#6E2E0E]">
            {PAS_ENCORE.map((l) => <li key={l} style={{ maxWidth: "none" }}>{l}</li>)}
          </ul>
        </section>

        <p className="mt-10 text-[15px] text-[#4A3A50]" data-testid="lien-formats">Toutes les fonctions, une par une : <Link href="/produit/fonctionnalites" className="font-semibold text-[#9E3157] underline">voir la liste complète</Link>. Images, carrousels, vidéos : <Link href="/produit/formats" className="font-semibold text-[#9E3157] underline">voir ce que Vercéa fait pour les formats autres que le texte</Link>.</p>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          <Link href="/produit/methode" className="block bg-[#F6E3E0] rounded-3xl p-6 no-underline text-[#2E1F33] hover:shadow-md transition-shadow">
            <span className="block font-semibold text-[17px]">La méthode</span>
            <span className="block text-[15px] leading-relaxed text-[#4A3A50] mt-2">Pour chaque étape : ce que fait l&apos;IA, ce que font des règles fixes, ce que vous décidez.</span>
          </Link>
          {ouvertures.preuves
            ? <Link href="/preuves" className="block bg-[#DCE9DF] rounded-3xl p-6 no-underline text-[#2E1F33] hover:shadow-md transition-shadow">
                <span className="block font-semibold text-[17px]">Les preuves</span>
                <span className="block text-[15px] leading-relaxed text-[#2F4A3C] mt-2">Ce que nous avons mesuré, ce que nous publions, et ses limites.</span>
              </Link>
            : <div className="bg-[#DCE9DF] rounded-3xl p-6"><span className="block font-semibold text-[17px]">Les preuves</span></div>}
          <Link href="/securite" className="block bg-white border border-[#EFE4E0] rounded-3xl p-6 no-underline text-[#2E1F33] hover:shadow-md transition-shadow">
            <span className="block font-semibold text-[17px]">Sécurité et confidentialité</span>
            <span className="block text-[15px] leading-relaxed text-[#4A3A50] mt-2">Où sont vos données, comment elles sont protégées, et ce que nous n&apos;avons pas (ni SOC 2 ni ISO 27001).</span>
          </Link>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-5 bg-[#2E1F33] text-[#FCF8F5] rounded-[28px] px-7 py-8">
          <p className="font-display text-[24px] leading-snug max-w-[560px]">{liaisons("Et si nous commencions par ce que vous savez ?")}</p>
          <Link href={JOIN_HREF} className="bg-[#C2456F] hover:bg-[#9E3157] text-white font-semibold px-7 py-3.5 rounded-full">{pick("Demander une invitation", "Tester gratuitement")}</Link>
        </div>
      </div>
    </Shell>
  );
}
