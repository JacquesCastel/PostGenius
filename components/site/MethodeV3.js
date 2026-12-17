// Page Méthode de la refonte (lot S4) : les mêmes contenus (lib/produitMethode.js), organisés par pôle. Servie par /produit/methode quand le nouveau site est actif ; sinon la page d'avant reste servie.
import Acc from "@/components/site/Accroche";
import Link from "next/link";
import Shell from "@/components/v2/Shell";
import SousNavProduit from "@/components/v2/SousNavProduit";
import { BRAND_NAME } from "@/lib/brand";
import { preuvesOuvertes } from "@/lib/sitePreuves";
import { liaisons } from "@/lib/typo";
import * as C from "@/lib/produitMethode";

export const metadataMethodeV3 = {
  title: `Comment l'outil fonctionne — ${BRAND_NAME}`,
  description: "Pour chaque étape, ce que fait l'IA, ce que vérifie un code que l'on peut lire, et ce que vous décidez.",
  alternates: { canonical: "/produit/methode" },
};

const H2 = "font-display text-[30px] sm:text-[36px] leading-[1.12] tracking-[-0.015em]";
const KICK = "text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F]";
const ACTEUR = { IA: ["#F6E3E0", "#7A2342"], Code: ["#DCE9DF", "#2B5340"], Vous: ["#FCE6D6", "#8A3B12"] };

// « **gras** » dans les textes de contenu
const gras = (t) => String(t).split("**").map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : p));
const Acteur = ({ nom }) => <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full mr-1.5" style={{ background: ACTEUR[nom][0], color: ACTEUR[nom][1] }}>{nom}</span>;
const Test = () => <span className="inline-block text-xs font-semibold bg-[#FCF8F5] border border-[#E8DCD8] text-[#6B5A70] px-3 py-1 rounded-full">{C.ETAT_TEST}</span>;
const Carte = ({ children, className = "" }) => <div className={`bg-white border border-[#EFE4E0] rounded-3xl p-6 ${className}`}>{children}</div>;
const P = ({ children, className = "" }) => <p className={`text-[16px] leading-relaxed text-[#4A3A50] ${className}`}>{children}</p>;
const Lien = ({ href, children }) => <Link href={href} className="font-semibold text-[#9E3157] hover:text-[#7A2342] underline">{children}</Link>;

export default function MethodeV3() {
  return (
    <Shell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-24" data-testid="methode-v3">
        <div className="entete-centre">
<SousNavProduit courante="/produit/methode" />
        <h1 className="font-display text-[38px] sm:text-[54px] leading-[1.06] tracking-[-0.02em]">{liaisons("Qui fait quoi, pôle après pôle.")}</h1>
        <p className="text-[19px] sm:text-xl leading-relaxed text-[#4A3A50] mt-6"><Acc>Pour chaque pôle, nous disons ce que fait l&apos;IA, ce que vérifie un code que l&apos;on peut lire, et ce que vous décidez.</Acc></p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5 text-[13px] font-semibold">
          <span className="px-3.5 py-1.5 rounded-full bg-[#F6E3E0] text-[#7A2342]">L&apos;intelligence explore, propose et rédige</span>
          <span className="px-3.5 py-1.5 rounded-full bg-[#DCE9DF] text-[#2B5340]">Les contrôles appliquent des règles explicites et signalent des écarts</span>
          <span className="px-3.5 py-1.5 rounded-full bg-[#FCE6D6] text-[#8A3B12]">Vous orientez, appréciez et décidez</span>
        </div>
</div>

        <section className="mt-14">
          <p className={KICK}>Pôle 1 · Connaissance</p>
          <h2 className={`${H2} mt-2 mb-3`}>{liaisons("Une base de connaissances qui vous appartient")}</h2>
          <P className="mb-5">Vous déposez des documents, des liens, des notes. C&apos;est ce qui sert de matière aux posts. Voici ce qui se passe ensuite.</P>
          <div className="grid gap-4 md:grid-cols-3">
            {C.MATIERE.map(([qui, texte]) => <Carte key={qui}><Acteur nom={qui} /><P className="mt-3">{texte}</P></Carte>)}
          </div>
          <P className="mt-5">Pour un nouveau post, les sources utiles au sujet sont choisies par le sens et par les mots. Les sources utilisées sont montrées à côté du post.</P>
        </section>
        <section className="mt-14">
          <p className={KICK}>Pôle 2 · Orientation éditoriale</p>
          <h2 className={`${H2} mt-2 mb-5`}>{liaisons("Savoir quoi publier, et quand")}</h2>
          <div className="grid gap-4 md:grid-cols-3">{C.ACCOMPAGNEMENT.map(([t, x]) => <Carte key={t}><h3 className="font-display text-[20px] mb-2">{liaisons(t)}</h3><P>{x}</P></Carte>)}</div>
        </section>
        <section className="mt-14">
          <p className={KICK}>Pôle 3 · Conception</p>
          <h2 className={`${H2} mt-2 mb-5`}>{liaisons("Une ligne, un rythme, des campagnes")}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {C.GESTION.map(([t, x, offre]) => (
              <Carte key={t}><h3 className="font-display text-[20px] mb-2">{liaisons(t, { fin: !offre })}{offre && <span className="inline-block ml-2 align-middle text-[11px] font-semibold bg-[#F6E3E0] text-[#7A2342] px-2.5 py-0.5 rounded-full font-body-v2">{offre}</span>}</h3><P>{x}</P></Carte>
            ))}
          </div>
        </section>
        <section className="mt-14">
          <p className={KICK}>Pôle 4 · Production : l&apos;écriture</p>
          <h2 className={`${H2} mt-2 mb-3`}>{liaisons("Ce que reçoit l'IA pour écrire")}</h2>
          <P className="mb-5">Votre profil et vos consignes de style, vos sources, vos remarques, la langue, l&apos;humeur, le public et l&apos;angle du post. Et des règles écrites noir sur blanc.</P>
          <Carte>
            <h3 className="font-semibold text-lg mb-3">Les règles données à l&apos;IA</h3>
            <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[16px] leading-relaxed text-[#4A3A50]">{C.REGLES_IA.map((r) => <li key={r}>{r}</li>)}</ul>
          </Carte>
          <div className="mt-4 bg-[#FCE6D6] rounded-2xl px-5 py-4 text-[15px] leading-relaxed text-[#6E2E0E]"><strong>Ce sont des consignes, pas des garanties.</strong> Une IA peut ne pas les suivre : c&apos;est pourquoi des contrôles existent après l&apos;écriture. Les sources ne sont pas citées dans le texte du post.</div>
        </section>
        <section className="mt-14">
          <p className={KICK}>Pôle 5 · Contrôle</p>
          <h2 className={`${H2} mt-2 mb-3`}>{liaisons("Un contrôle à chaque étape")}</h2>
          <P className="mb-5">Avant, pendant, après. Les contrôles de code s&apos;exécutent d&apos;eux-mêmes ; la relecture indépendante se déclenche à la demande. Aucun ne décide à votre place : chacun vous montre quelque chose, et vous choisissez. Les contrôles sont des aides ; vous restez responsable de ce que vous publiez.</P>
          <div className="grid gap-4 md:grid-cols-3">
            {C.CONTROLES_ETAPES.map((c) => (
              <Carte key={c.titre}>
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#6B5A70]">{c.quand}</p>
                <h3 className="font-display text-[20px] leading-[1.2] mt-2 mb-2.5">{liaisons(c.titre)}</h3>
                <P>{c.texte} {c.fort && <strong>{c.fort}</strong>}{c.suite}{c.lien && <> <Lien href={c.lien[0]}>{c.lien[1]}</Lien>.</>}</P>
                <div className="mt-3">{c.acteurs.map((a) => <Acteur key={a} nom={a} />)}</div>
                {c.test && <p className="mt-3"><Test /></p>}
              </Carte>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-3 mt-4">
            {C.CONTROLES_APRES.map((c0) => { const c = c0.titre.startsWith("Les chiffres sont comparés") ? { ...c0, texte: "Les chiffres du texte sont comparés à ce que vous avez fourni ; les écarts détectés sont signalés, avec leur unité (six au plus). Ce n'est ni une vérification factuelle, ni une détection exhaustive." } : c0; return (
              <Carte key={c.titre}>
                <h3 className="font-display text-[20px] leading-[1.2] mb-2.5">{liaisons(c.titre)}</h3>
                <P>{gras(c.texte)}{c.lien && <> <Lien href={c.lien[0]}>{c.lien[1]}</Lien>.</>}{c.suite}</P>
                <div className="mt-3">{c.acteurs.map((a) => <Acteur key={a} nom={a} />)}</div>
                {c.test && <p className="mt-3"><Test /></p>}
              </Carte>
            ); })}
          </div>
          <Carte className="mt-4">
            <h3 className="font-display text-[22px] leading-[1.2] mb-2.5">{liaisons("Vos consignes sont contrôlées sur chaque post")}</h3>
            <P>{gras(C.CONSIGNES_TEXTE)}</P>
            <div className="mt-4 flex flex-wrap gap-2">{C.CONSIGNES_POINTS.map((p) => <span key={p} className="text-[13px] font-semibold bg-[#FCF8F5] border border-[#EFE4E0] text-[#4A3A50] px-3 py-1.5 rounded-full">{p}</span>)}</div>
            <P className="mt-4">{C.CONSIGNES_LIMITE}</P>
          </Carte>
        </section>
        <section className="mt-14">
          <p className={KICK}>Pôle 6 · Quand il y a un doute</p>
          <h2 className={`${H2} mt-2 mb-3`}>Vous tranchez.</h2>
          <P className="mb-5">Pour un post libre, le texte n&apos;est jamais modifié sans vous : chaque doute vous est montré, avec le passage concerné. Dans une campagne, deux corrections mécaniques sûres (émojis retirés si vous demandez zéro émoji, hashtags ramenés au maximum) sont appliquées, suivies d&apos;une seule relance de rédaction ; la meilleure des deux versions est gardée. Les gestes ci-dessous appartiennent à la relecture indépendante, <strong>en test auprès de comptes sélectionnés</strong>.</P>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {C.GESTES.map(([nom, texte]) => <div key={nom} className="bg-[#FCE6D6] rounded-2xl p-5"><strong className="block text-[16px] text-[#6E2E0E]">{nom}</strong><p className="text-[14px] leading-relaxed text-[#6E2E0E] mt-1">{texte}</p></div>)}
          </div>
          <P className="mt-5"><strong>Une exception, à connaître :</strong> avec les offres Pro et Agence, la validation avant publication est activée par défaut. Si vous la désactivez, ou si vous activez vous-même le pilote automatique ou la publication autonome du copilote (désactivés par défaut, et jamais proposés aux comptes clients d&apos;une agence), des publications peuvent être programmées sans relecture préalable.</P>
          <P className="mt-3">Les gestes Confirmer, Modifier, Reformuler et Retirer sont ceux de la relecture indépendante, aujourd&apos;hui <strong>{C.ETAT_TEST.toLowerCase()}</strong>.</P>
        </section>
        <section className="mt-14">
          <p className={KICK}>Pôle 7 · Pilotage</p>
          <h2 className={`${H2} mt-2 mb-3`}>{liaisons("Vous gardez la main, jusqu'à la publication")}</h2>
          <P>Calendrier, programmation manuelle, validation avant envoi (offres Pro et Agence), publication avec l&apos;autorisation OAuth de LinkedIn, résultats lus avec leurs limites. Un assistant externe ne peut ni programmer ni publier. Le détail des fonctions est sur la page <Lien href="/produit">Produit</Lien>.</P>
        </section>
        <section className="mt-14 bg-[#F6E3E0] rounded-[28px] p-7 sm:p-9">
          <h2 className={`${H2} mb-4`}>{liaisons("Ce que l'outil ne fait pas")}</h2>
          <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[16px] leading-relaxed text-[#4A3A50]">{C.LIMITES.map((l0) => { const l = l0.startsWith("Il ne garantit pas qu'un chiffre est exact") ? "Il ne garantit pas qu'un chiffre est exact : il compare les chiffres à vos informations et signale les écarts détectés, sans détection exhaustive." : l0; return <li key={l}>{l}</li>; })}</ul>
          {preuvesOuvertes() && <P className="mt-5">Ce que nous avons mesuré, et comment le vérifier : <Lien href="/preuves">la page Preuves</Lien>.</P>}
        </section>
      </div>
    </Shell>
  );
}
