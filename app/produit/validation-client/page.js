import { withSeo } from "@/lib/cms/seo";
import { notFound } from "next/navigation";
import Link from "next/link";
import Shell from "@/components/v2/Shell";
import SousNavProduit from "@/components/v2/SousNavProduit";
import { BRAND_NAME } from "@/lib/brand";
import { produitOuvert } from "@/lib/siteProduit";
import { PLANS, TRIAL_DAYS } from "@/lib/plans";
import { MAX_AGENCY_CLIENTS } from "@/lib/agency";
import { liaisons, liaisonsEm } from "@/lib/typo";
import { FAQ_VALIDATION } from "@/lib/produitValidation";

export const dynamic = "force-dynamic";

// Page qui répond à une question précise : comment faire valider ses posts LinkedIn par chaque client, sans compte pour le client.
// Chaque phrase décrit ce que fait le code (lib/approval.js, app/api/approve, lib/engagementEmails.js) : voir docs/site/fonctionnement-faits-verifies.md.
const metadataCode = {
  title: `Faire valider les posts LinkedIn par chaque client — ${BRAND_NAME}`,
  description: "Chaque client reçoit un lien privé, sans compte à créer : il relit chaque post, le valide ou demande une modification. Vous êtes prévenu, rien ne part sans son accord.",
  alternates: { canonical: "/produit/validation-client" },
};

const H2 = "font-display text-[30px] sm:text-[36px] leading-[1.12] tracking-[-0.015em]";
const KICK = "text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F]";
const Carte = ({ children, className = "" }) => <div className={`bg-white border border-[#EFE4E0] rounded-3xl p-6 ${className}`}>{children}</div>;
const P = ({ children, className = "" }) => <p className={`text-[16px] leading-relaxed text-[#4A3A50] ${className}`}>{children}</p>;

const ETAPES = [
  ["Vous préparez les posts du client", "Dans l'espace de ce client, vous écrivez ou vous importez ses posts, avec son profil de rédaction et sa base de connaissances. Vous les envoyez à validation : ils prennent le statut « À valider » et ne partent pas."],
  ["Le client reçoit un lien privé", "Un lien secret, propre à ce client, lui est envoyé par e-mail depuis Vercéa. Il l'ouvre sans créer de compte ni de mot de passe. Le même lien lui donne accès à ses prochains posts."],
  ["Il relit, valide ou demande une modification", "Pour chaque post, il voit le texte, l'image et la date de publication prévue. Un clic valide le post, qui sera publié à la date prévue. Pour une modification, il écrit ce qui doit changer : le commentaire est obligatoire."],
  ["Vous êtes prévenu", "Chaque validation ou demande de modification déclenche une notification dans l'application et un e-mail aux personnes concernées par ce client. Les demandes apparaissent dans la liste « À traiter »."],
];

export default function ValidationClientPage() {
  if (!produitOuvert()) notFound();
  const agence = PLANS.agence;
  const titre = liaisonsEm("Faire valider les posts LinkedIn", "par chaque client.");
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_VALIDATION.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })),
  };
  return (
    <Shell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-24">
        <div className="entete-centre">
          <SousNavProduit courante="/produit/validation-client" />
          <h1 className="font-display text-[38px] sm:text-[54px] leading-[1.06] tracking-[-0.02em]">{titre[0]}<em className="text-[#C2456F]">{titre[1]}</em></h1>
          <p className="text-[19px] sm:text-xl leading-relaxed text-[#4A3A50] mt-6" data-testid="validation-reponse">
            Chaque client de votre agence reçoit un <strong>lien privé, sans compte à créer</strong>. Il y relit ses posts, valide ceux qui lui conviennent ou demande une modification. Un post à valider ne part pas tant que le client ne l&apos;a pas validé. Vous êtes prévenu à chaque décision.
          </p>
        </div>

        <section className="mt-14">
          <p className={KICK}>Le parcours</p>
          <h2 className={`${H2} mt-2 mb-5`}>{liaisons("Quatre étapes, du brouillon à la publication")}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {ETAPES.map(([t, d], i) => (
              <Carte key={t}>
                <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-[#F6E3E0] text-[#7A2342]">Étape {i + 1}</span>
                <h3 className="font-semibold text-lg mt-3 mb-2">{t}</h3>
                <P>{d}</P>
              </Carte>
            ))}
          </div>
        </section>

        <section className="mt-14">
          <p className={KICK}>Ce que voit le client</p>
          <h2 className={`${H2} mt-2 mb-5`}>{liaisons("Une page simple, sans compte")}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <Carte><h3 className="font-semibold text-lg mb-2">Sans inscription</h3><P>Le lien secret fait office d&apos;accès : pas de compte, pas de mot de passe. Vous pouvez à tout moment générer un nouveau lien, ce qui invalide l&apos;ancien.</P></Carte>
            <Carte><h3 className="font-semibold text-lg mb-2">Le post tel qu&apos;il sera publié</h3><P>Le texte, l&apos;image, le compte concerné (profil ou page entreprise) et la date de publication prévue.</P></Carte>
            <Carte><h3 className="font-semibold text-lg mb-2">Deux gestes</h3><P>« Valider » ou « Demander une modification », avec un commentaire. Une fois la demande envoyée, le post reste en attente de votre réponse.</P></Carte>
          </div>
        </section>

        <section className="mt-14">
          <p className={KICK}>Les relances</p>
          <h2 className={`${H2} mt-2 mb-3`}>{liaisons("Relancer sans y penser")}</h2>
          <P>Si vous activez les relances pour un client, Vercéa lui renvoie un e-mail tous les 3 jours tant que des posts attendent sa validation, jusqu&apos;à 3 relances par série. Le réglage est propre à chaque client et désactivé par défaut. La relance s&apos;arrête dès qu&apos;aucun post n&apos;attend plus.</P>
        </section>

        <section className="mt-14">
          <p className={KICK}>Ce que vous gardez en main</p>
          <h2 className={`${H2} mt-2 mb-5`}>{liaisons("Vous décidez de ce qui est envoyé")}</h2>
          <Carte>
            <ul className="list-disc pl-5 flex flex-col gap-2.5 text-[16px] leading-relaxed text-[#4A3A50]">
              <li>Un espace par client : son profil de rédaction, sa base de connaissances, ses posts et ses résultats ne se mélangent pas avec ceux des autres clients.</li>
              <li>Vous choisissez qui reçoit le lien et à quelle adresse e-mail.</li>
              <li>Vous voyez, pour chaque post, s&apos;il est validé, en attente ou en demande de modification.</li>
              <li>Un rapport mensuel par client, partageable en lecture seule, complète le suivi.</li>
            </ul>
          </Carte>
          <div className="mt-4 bg-[#FCE6D6] rounded-2xl px-5 py-4 text-[15px] leading-relaxed text-[#6E2E0E]">
            <strong>Une exception à connaître.</strong> Le pilote automatique, désactivé par défaut, peut programmer directement la meilleure recommandation sans passer par « À valider ». Si vous voulez que chaque post passe par le client, laissez-le désactivé.
          </div>
        </section>

        <section className="mt-14">
          <p className={KICK}>Les offres</p>
          <h2 className={`${H2} mt-2 mb-3`}>{liaisons("La validation client est dans l'offre Agence")}</h2>
          <P>L&apos;offre {agence.name} coûte {agence.price} € HT par mois. Elle inclut jusqu&apos;à {MAX_AGENCY_CLIENTS} clients gérés et {agence.users} utilisateurs ; au-delà, sur contact. Essai gratuit de {TRIAL_DAYS} jours, sans carte bancaire. Le détail de ce que comprend chaque offre est sur la page <Link href="/tarifs" className="font-semibold text-[#9E3157] hover:text-[#7A2342] underline">Tarifs</Link>.</P>
        </section>

        <section className="mt-14" data-testid="validation-faq">
          <p className={KICK}>Questions fréquentes</p>
          <h2 className={`${H2} mt-2 mb-5`}>{liaisons("Ce que l'on nous demande")}</h2>
          <div className="flex flex-col gap-4">
            {FAQ_VALIDATION.map(([q, r]) => <Carte key={q}><h3 className="font-semibold text-[17px] mb-2">{q}</h3><P>{r}</P></Carte>)}
          </div>
        </section>

        <section className="mt-14 text-center">
          <Link href="/agences" className="inline-block bg-[#C2456F] hover:bg-[#9E3157] text-white font-semibold px-7 py-3 rounded-full">Voir l&apos;offre Agence</Link>
          <p className="mt-3 text-[14px] text-[#6B5A70]">Voir aussi : <Link href="/produit/methode" className="font-semibold text-[#9E3157] underline">comment l&apos;outil fonctionne</Link>, <Link href="/produit/verification" className="font-semibold text-[#9E3157] underline">les chiffres à vérifier</Link>.</p>
        </section>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq).replace(/</g, "\\u003c") }} />
    </Shell>
  );
}

export async function generateMetadata() {
  return withSeo("/produit/validation-client", metadataCode);
}
