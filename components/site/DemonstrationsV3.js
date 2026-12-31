import Link from "next/link";
import Acc from "@/components/site/Accroche";
import Shell from "@/components/v2/Shell";
import HeroPourQui, { Visuel, Ligne } from "@/components/site/HeroPourQui";
import { BRAND_NAME } from "@/lib/brand";
import { JOIN_HREF, pick } from "@/lib/access";
import { liaisons } from "@/lib/typo";
import { chargerOuvertures } from "@/lib/siteNavServer";
import { BROUILLON_EXPERT } from "@/components/site/demoExpert";

// Démonstrations (lot S6) : deux scénarios préparés, un par univers (Expert, Agence).
// Chaque scénario est construit à partir de fonctions disponibles ; toutes les données sont fictives et le disent. Aucune génération n'a lieu sur cette page.
export const metadataDemosV3 = {
  title: `Démonstrations — ${BRAND_NAME}`,
  description: `Voir une connaissance devenir une prise de parole : deux scénarios préparés, un pour l'expert, un pour l'agence, avec des données fictives signalées comme telles.`,
  alternates: { canonical: "/demonstrations" },
};

const KICK = "text-[13px] font-semibold uppercase tracking-[0.1em] text-[#C2456F]";
const H2 = "font-display text-[32px] sm:text-[44px] leading-[1.1] tracking-[-0.015em]";

const EXPERT = {
  id: "expert", kicker: "Scénario 01 · Expert", titre: "Une consultante transforme une note de mission en prise de parole.",
  contexte: "Camille Roussel (personnage fictif), consultante indépendante en conduite du changement.",
  etapes: [
    ["Elle dépose sa matière", "Une note de mission : « Sur 14 missions, 9 ont retenu trois indicateurs avant le lancement. Les 5 autres en ont choisi après coup. »", "Connaissance"],
    ["Le copilote propose un angle", "Sujet : mesurer avant de lancer. Angle : un retour d'expérience de terrain. Pourquoi maintenant : l'écart entre les 9 et les 5 missions est un constat qu'elle est seule à pouvoir faire.", "Orientation éditoriale"],
    ["Le brouillon est rédigé à sa voix", "Ton posé, pas d'émojis, deux hashtags au plus, ses mots « accompagner » et « arbitrer ». Elle retouche l'accroche.", "Production"],
    ["Les contrôles s'exécutent", "« 14 », « 9 » et « 5 » sont retrouvés dans sa note. Si un « 37 % » ne figurait dans aucun de ses documents, le contrôle pourrait le signaler comme un écart : elle le regarderait avant de publier.", "Contrôle"],
    ["Elle décide et programme", "Elle relit, valide, choisit le jour. Rien ne part sans son accord.", "Pilotage"],
  ],
  post: BROUILLON_EXPERT.join("\n\n"),
};

const AGENCE = {
  id: "agence", kicker: "Scénario 02 · Agence", titre: "Une agence prépare deux clients sans mélanger leurs voix.",
  contexte: "L'agence Cap Nord (fictive) suit deux clients : un cabinet d'architectes et un fabricant de mobilier.",
  etapes: [
    ["Un espace par client", "Chaque client a son profil de rédaction, sa base de connaissances et ses limites d'usage. Le cabinet d'architectes écrit posément ; le fabricant écrit court.", "Connaissance"],
    ["Des orientations par client", "Pour le cabinet : trois piliers (chantiers, matériaux, transmission). Chaque recommandation affiche son angle et la raison de sa pertinence.", "Orientation éditoriale"],
    ["Une série plutôt qu'un post", "Une campagne de quatre prises de parole sur la réhabilitation d'un bâtiment ; l'agence en valide d'abord un exemple.", "Conception"],
    ["Rédaction et contrôles", "Le texte s'appuie sur les documents du client. Les chiffres du texte sont comparés à ces documents et les écarts détectés sont signalés ; le contrôle de forme note l'accroche et l'aération.", "Production"],
    ["Le client valide depuis un lien privé", "Il relit sans créer de compte, commente ; l'agence est prévenue. Un rapport mensuel en lecture seule récapitule les posts publiés.", "Pilotage"],
  ],
  identites: [
    ["Cabinet d'architectes", "Voix posée, vouvoiement, vocabulaire de chantier (structure, matériaux, mise en œuvre). Il parle de ce que le bâtiment transmet."],
    ["Fabricant de mobilier", "Voix directe, phrases courtes, vocabulaire d'atelier (essence de bois, assemblage, finition). Il parle de ce que l'objet apporte au quotidien."],
  ],
  posts: [
    {
      client: "Cabinet d'architectes",
      source: "Source fictive, dossier de chantier du cabinet (extrait) : « Réhabilitation de l'ancienne halle : 80 % de la structure existante conservée, planchers et charpente maintenus. »",
      texte: "Réhabiliter plutôt que reconstruire : sur ce chantier, 80 % de la structure a été conservée.\n\nCe que cela change pour les équipes, et pour ce que nous transmettons ensuite aux suivantes.",
      note: "« 80 % » correspond à un chiffre du dossier de chantier : aucun écart détecté.",
    },
    {
      client: "Fabricant de mobilier",
      source: "Source fictive, fiche produit du fabricant (extrait) : « Table Orme : chêne massif, plateau de 4 cm, assemblage sans vis visible, fabriquée en 6 semaines. »",
      texte: "Table Orme : chêne massif, plateau de 4 cm.\n\nAssemblage sans vis visible.\n\nFabriquée en 6 semaines.",
      note: "« 4 cm » et « 6 semaines » correspondent à des chiffres de la fiche produit : aucun écart détecté.",
    },
  ],
  comparaison: [
    ["", "Cabinet d'architectes", "Fabricant de mobilier"],
    ["Construction", "Une idée en deux phrases, ouverte sur ce qui se transmet", "Trois phrases courtes, une information chacune"],
    ["Vocabulaire", "structure, équipes, transmettre", "chêne, plateau, assemblage"],
    ["Pronom", "« nous »", "aucun : l'objet parle"],
  ],
};

function Scenario({ s, fond }) {
  return (
    <section id={s.id} data-testid={`demo-${s.id}`} className="scroll-mt-24 rounded-[32px] p-7 sm:p-12" style={{ background: fond.bg, color: fond.fg }}>
      <p className="text-[13px] font-semibold uppercase tracking-[0.1em]" style={{ color: fond.kick }}>{s.kicker}</p>
      <h2 className={`${H2} mt-3 max-w-[780px]`}>{liaisons(s.titre)}</h2>
      <p className="mt-4 text-[16px] leading-relaxed max-w-[680px]" style={{ color: fond.soft }}>{s.contexte}</p>
      <ol className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-5">
        {s.etapes.map(([t, x, pole], i) => (
          <li key={t} className="border-t pt-5 min-w-0" style={{ borderColor: fond.trait }}>
            <p className="font-display text-[15px]" style={{ color: fond.kick }}>0{i + 1} · {pole}</p>
            <h3 className="font-display text-[21px] leading-[1.15] mt-1.5">{t}</h3>
            <p className="text-[15px] leading-relaxed mt-2.5" style={{ color: fond.soft }}>{x}</p>
          </li>
        ))}
      </ol>
      {s.identites && (
        <div className="mt-10 grid gap-4 sm:grid-cols-2" data-testid="demo-identites">
          {s.identites.map(([nom, voix]) => (
            <div key={nom} className="carte-centree rounded-2xl p-5 bg-white/60">
              <p className="font-display text-[18px]">{nom}</p>
              <p className="text-[15px] leading-relaxed mt-1.5" style={{ maxWidth: "none" }}>{voix}</p>
            </div>
          ))}
        </div>
      )}
      {s.posts ? (
        <>
          <div className="mt-10 grid gap-6 lg:grid-cols-2" data-testid="demo-posts-agence">
            {s.posts.map((x) => (
              <div key={x.client} className="flex flex-col gap-4">
                <p className="text-[14px] leading-relaxed italic" style={{ color: fond.soft }}>{x.source}</p>
                <div className="bg-white text-[#2E1F33] rounded-[28px] p-6 sm:p-8 shadow-[0_24px_50px_rgba(0,0,0,0.12)] flex-1">
                  <div className="flex justify-between items-center gap-3 mb-4 flex-wrap">
                    <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#6B5A70]">Brouillon · {x.client}</span>
                    <span className="text-xs font-semibold bg-[#F6E3E0] text-[#7A2342] px-3 py-1 rounded-full">Exemple fictif · scénario préparé</span>
                  </div>
                  {x.texte.split("\n\n").map((p) => <p key={p} className="text-base leading-[1.65] mb-3 last:mb-0" style={{ maxWidth: "none" }}>{p}</p>)}
                  <div className="mt-4 bg-[#DCE9DF] rounded-2xl px-4 py-3 text-sm leading-relaxed text-[#1F4030]">{x.note}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-8 overflow-x-auto" data-testid="demo-comparaison-voix">
            <p className="font-display text-[20px] mb-3">Deux voix, côte à côte</p>
            <table className="w-full min-w-[560px] text-[15px] text-left border-collapse">
              <tbody>
                {s.comparaison.map((r, i) => (
                  <tr key={i} className="border-t" style={{ borderColor: fond.trait }}>
                    {r.map((c, j) => i === 0 || j === 0 ? <th key={j} scope={i === 0 ? "col" : "row"} className="py-2.5 pr-4 font-semibold align-top">{c}</th> : <td key={j} className="py-2.5 pr-4 align-top" style={{ color: fond.soft }}>{c}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="mt-10 bg-white text-[#2E1F33] rounded-[28px] p-6 sm:p-8 shadow-[0_24px_50px_rgba(0,0,0,0.12)]">
          <div className="flex justify-between items-center gap-3 mb-4">
            <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#6B5A70]">Brouillon de post</span>
            <span className="text-xs font-semibold bg-[#F6E3E0] text-[#7A2342] px-3 py-1 rounded-full">Exemple fictif · scénario préparé</span>
          </div>
          {s.post.split("\n\n").map((p) => <p key={p} className="text-base leading-[1.65] mb-3 last:mb-0" style={{ maxWidth: "none" }}>{p}</p>)}
        </div>
      )}
    </section>
  );
}

export default async function DemonstrationsV3() {
  const o = await chargerOuvertures();
  const cta = "bg-[#C2456F] hover:bg-[#9E3157] text-white font-semibold px-7 py-3.5 rounded-full transition-colors";
  return (
    <Shell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-24" data-testid="demos-v3">
        <HeroPourQui
          testid="demos-hero"
          kicker="Démonstrations"
          titre={liaisons("Voir une connaissance devenir une prise de parole.")}
          intro={<p style={{ maxWidth: "none" }}><Acc>Deux scénarios, un pour l&apos;expert, un pour l&apos;agence, qui suivent le chemin de l&apos;outil : de la matière au texte relu.</Acc></p>}
          visuel={
            <Visuel testid="demos-hero-visuel" arriere="Étude de cas" avant="Dictée" entete="Deux scénarios">
              <ul className="flex flex-col gap-2.5" style={{ maxWidth: "none" }}>
                <Ligne titre="01 · Expert" etat="Note → post relu" ton="neutre" />
                <Ligne titre="02 · Agence" etat="Client → post validé" ton="neutre" />
              </ul>
            </Visuel>
          }
        />

        <div className="mt-8 max-w-[860px] mx-auto text-center rounded-3xl bg-[#FCF8F5] border border-[#E8DCD8] px-6 py-5 text-[15px] leading-relaxed text-[#4A3A50]" data-testid="demos-avertissement">
          <strong className="block text-[#2E1F33]">Des scénarios préparés, avec des données fictives</strong>
          Les personnes, les entreprises et les chiffres sont inventés. Les étapes décrivent des fonctions disponibles ; aucune génération n&apos;a lieu sur cette page, et ces exemples ne sont pas des résultats mesurés.
        </div>

        <nav aria-label="Scénarios" className="mt-8 flex flex-wrap justify-center gap-3 text-[14px] font-semibold">
          <a href="#expert" className="px-5 py-2 rounded-full bg-[#F6E3E0] text-[#7A2342] no-underline">01 · Expert</a>
          <a href="#agence" className="px-5 py-2 rounded-full bg-[#F6E3E0] text-[#7A2342] no-underline">02 · Agence</a>
        </nav>

        <div className="mt-12 flex flex-col gap-8">
          <Scenario s={EXPERT} fond={{ bg: "#2E1F33", fg: "#FCF8F5", kick: "#F2B7C9", soft: "#E6D9E0", trait: "rgba(255,255,255,0.2)" }} />
          <Scenario s={AGENCE} fond={{ bg: "#DCE9DF", fg: "#1F2E26", kick: "#2B5340", soft: "#2F4A3C", trait: "rgba(43,83,64,0.3)" }} />
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-5 bg-white border border-[#EFE4E0] rounded-[28px] px-7 py-8">
          <p className="font-display text-[24px] leading-snug max-w-[560px]">{liaisons("Et si nous partions de ce que vous savez ?")}</p>
          <div className="flex flex-wrap gap-3">
            <Link href={JOIN_HREF} className={cta}>{pick("Demander une invitation", "Tester gratuitement")}</Link>
            {o.preuves && <Link href="/preuves" className="border-[1.5px] border-[#C2456F] text-[#9E3157] hover:bg-[#F6E3E0] font-semibold px-7 py-3 rounded-full">Voir les preuves</Link>}
          </div>
        </div>
      </div>
    </Shell>
  );
}
