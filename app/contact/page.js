import { withSeo } from "@/lib/cms/seo";
import { Mail, Clock, MessagesSquare } from "lucide-react";
import Shell from "@/components/v2/Shell";
import ContactForm from "./ContactForm";
import { CONTACT_EMAIL } from "@/lib/contact";
import { pick } from "@/lib/access";
import { BRAND_NAME } from "@/lib/brand";
import { liaisons, liaisonsEm } from "@/lib/typo";
import { siteV2Actif } from "@/lib/sitePreview";

const metadataAvant = {
  title: `Contact — ${BRAND_NAME}`,
  description:
    `Une question sur ${BRAND_NAME}, une demande de démo ou un besoin spécifique ? Écrivez-nous, nous répondons rapidement.`,
  alternates: { canonical: "/contact" },
};

const metadataV2 = {
  title: `Contact — ${BRAND_NAME}`,
  description: `Une question sur ${BRAND_NAME}, une démonstration, l'offre Agence ou l'offre Entreprise ? Parlons de votre communication éditoriale.`,
  alternates: { canonical: "/contact" },
};
async function metadataCode() {
  return siteV2Actif() ? metadataV2 : metadataAvant;
}

// Motifs de la refonte : ils préremplissent le sujet du formulaire (le formulaire et la messagerie ne changent pas).
const MOTIFS = [
  ["decouvrir", "Découvrir Vercéa", "Découvrir Vercéa"],
  ["demonstration", "Demander une démonstration", "Demande de démonstration"],
  ["agence", "Offre Agence", "Offre Agence"],
  ["pilote", "Offre Entreprise", "Offre Entreprise"], // clé « pilote » conservée : d'anciens liens /contact?sujet=pilote existent
  ["pages", "Plus de pages", "Demande de pages supplémentaires (offre Entreprise)"],
  ["support", "Support", "Support"],
  ["autre", "Autre demande", ""],
];

const POINTS_V2 = [
  { icon: MessagesSquare, bg: "#F6E3E0", fg: "#7A2342", title: "Avant-vente & démonstration", text: "Vous hésitez sur l'offre adaptée ou vous souhaitez une démonstration ? Nous vous accompagnons." },
  { icon: Mail, bg: "#DCE9DF", fg: "#2B5340", title: "Support", text: "Une difficulté technique, une question sur votre compte ? Nous vous accompagnons." },
  { icon: Clock, bg: "#FCE6D6", fg: "#8A3B12", title: "Notre réponse", text: "Nous vous répondons à l'adresse que vous indiquez." },
];

const POINTS = [
  { icon: MessagesSquare, bg: "#F6E3E0", fg: "#7A2342", title: "Avant-vente & démo", text: "Vous hésitez sur l'offre adaptée ou vous voulez une démo ? On vous guide." },
  { icon: Mail, bg: "#DCE9DF", fg: "#2B5340", title: "Support", text: "Un souci technique, une question sur votre compte ? On vous débloque." },
  { icon: Clock, bg: "#FCE6D6", fg: "#8A3B12", title: "Réponse rapide", text: "Nous répondons en général sous 24 h ouvrées, à l'adresse que vous indiquez." },
];

// Nouveau style (v2). Le texte est celui de la page précédente ; seule la mise en forme change.
export default async function ContactPage({ searchParams } = {}) {
  const v2 = siteV2Actif();
  const sp = (await searchParams) || {};
  const motif = v2 ? MOTIFS.find(([id]) => id === sp.sujet) : null;
  const points = v2 ? POINTS_V2 : POINTS;
  const titre = v2 ? liaisonsEm("Parlons de votre", "communication.") : liaisonsEm("Parlons de votre présence", "LinkedIn.");
  return (
    <Shell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-24">
        <div className={siteV2Actif() ? "" : "entete-centre"}>
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F]">Contact</p>
          <h1 className="font-display text-[40px] sm:text-[50px] leading-[1.08] tracking-[-0.02em] mt-3">
            {titre[0]}<em className="text-[#C2456F]">{titre[1]}</em>
          </h1>
          <p className="text-lg text-[#4A3A50] mt-5 leading-relaxed">
            {v2 ? "Une question sur Vercéa, une démonstration, l'offre Agence, l'offre Entreprise ou une difficulté technique ?" : "Une question sur les offres, une demande de démo, un besoin particulier ou un souci technique ?"}
            {v2 ? "Écrivez-nous : notre équipe est à votre disposition." : "Écrivez-nous : une vraie personne vous lit et vous répond."}
          </p>
          <p className="text-base text-[#4A3A50] mt-4 leading-relaxed">
            {pick(`${BRAND_NAME} est en bêta fermée : pour y participer, demandez une invitation sur la page de la bêta. Le formulaire est là pour tout le reste.`, `Pas besoin d'attendre pour tester ${BRAND_NAME} — l'essai est gratuit pendant 14 jours, sans carte bancaire. Le formulaire est là pour tout le reste.`)}
          </p>
        </div>
        <div className="mt-12 flex flex-wrap gap-12 lg:gap-16 items-start">
        <div className="flex-[1_1_420px] min-w-0">
          <ul className="mt-9 space-y-5">
            {points.map((p) => (
              <li key={p.title} className="flex items-start gap-4">
                <span className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center" style={{ background: p.bg, color: p.fg }}>
                  <p.icon size={20} />
                </span>
                <div>
                  <p className="font-semibold text-[17px]">{p.title}</p>
                  <p className="text-[15px] text-[#4A3A50] leading-relaxed mt-1">{p.text}</p>
                </div>
              </li>
            ))}
          </ul>

          {siteV2Actif() && (
            <p className="mt-8 rounded-2xl bg-[#FCF8F5] border border-[#E8DCD8] px-5 py-4 text-[15px] leading-relaxed text-[#4A3A50]" data-testid="contact-pilote">
              <strong className="block text-[#2E1F33]">Offre Entreprise</strong>
              Pour une question sur l'offre Entreprise, choisissez le motif « Offre Entreprise » dans le formulaire, et décrivez la connaissance que votre organisation voudrait faire parler.
            </p>
          )}

          <p className="mt-8 inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-[#4A3A50]">
            <Mail size={16} className="text-[#C2456F]" /> ou directement :{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-[#9E3157] hover:underline">
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>

        <div className="flex-[1_1_380px] min-w-0 max-w-[460px] bg-white rounded-[28px] border border-[#EFE4E0] p-7 sm:p-8 shadow-[0_18px_40px_rgba(46,31,51,0.08)]">
          <h2 className="text-[22px] font-semibold">{liaisons("Envoyez-nous un message")}</h2>
          <p className="text-sm text-[#6B5A70] mt-1.5 mb-6">On vous répond à l&apos;adresse indiquée.</p>
          {v2 && (
            <p className="flex flex-wrap gap-2 mb-5" data-testid="contact-motifs">
              {MOTIFS.map(([id, libelle]) => (
                <a key={id} href={`/contact?sujet=${id}`} aria-current={motif?.[0] === id ? "true" : undefined} className={`text-[13px] font-semibold px-3.5 py-1.5 rounded-full no-underline border ${motif?.[0] === id ? "bg-[#C2456F] text-white border-[#C2456F]" : "bg-[#FCF8F5] text-[#7A2342] border-[#E8DCD8] hover:bg-[#F6E3E0]"}`}>{libelle}</a>
              ))}
            </p>
          )}
          <ContactForm key={motif?.[0] || "defaut"} variant="v2" defaultSubject={motif?.[2] || ""} />
        </div>
        </div>
      </div>
    </Shell>
  );
}

export async function generateMetadata() {
  return withSeo("/contact", await metadataCode());
}
