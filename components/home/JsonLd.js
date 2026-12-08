import { pick } from "@/lib/access";
import { siteV2Actif } from "@/lib/sitePreview";

// Données structurées de la page d'accueil (Organisation et application), partagées par l'ancienne et la nouvelle accueil.
export default function JsonLd() {
  // Adresse du site lue dans APP_URL (le domaine réellement servi) ; vercea.app seulement à défaut.
  const site = (process.env.APP_URL || "https://vercea.app").replace(/\/$/, "");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify([
          { "@context": "https://schema.org", "@type": "Organization", name: "Vercéa", url: site, logo: `${site}/icon.svg` },
          {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "Vercéa",
            applicationCategory: "BusinessApplication",
            operatingSystem: "Web",
            inLanguage: "fr",
            url: site,
            description: siteV2Actif()
              ? "Un environnement de travail pour la communication éditoriale : constituer son capital de connaissances, orienter, concevoir, produire, contrôler et piloter ses prises de parole. Pour experts, agences et organisations."
              : "Création, validation, programmation et suivi de posts LinkedIn assistés par IA, pour indépendants et agences.",
            offers: { "@type": "Offer", price: "0", priceCurrency: "EUR", description: pick("Accès sur invitation pendant la bêta fermée, sans carte bancaire", "Essai gratuit 14 jours, sans carte bancaire") },
          },
        ]).replace(/</g, "\\u003c"),
      }}
    />
  );
}
