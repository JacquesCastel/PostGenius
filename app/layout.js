import "./globals.css";
import Analytics from "@/components/Analytics";
import { previewActif, siteV2Actif } from "@/lib/sitePreview";

const SITE = (process.env.APP_URL || "https://vercea.app").replace(/\/$/, "");

const metadataBase = {
  metadataBase: new URL(SITE),
  title: "Vercéa — Générateur de posts LinkedIn",
  description: "Générez des posts LinkedIn percutants avec l'IA et publiez-les en un clic.",
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/favicon.ico", sizes: "any" }], shortcut: "/favicon.ico", apple: { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" } },
  // Aperçu des liens partagés (LinkedIn, Slack…) ; l'image est app/opengraph-image.js
  openGraph: { type: "website", siteName: "Vercéa", locale: "fr_FR" },
  twitter: { card: "summary_large_image" },
  // Prévisualisation de la refonte : non indexable (la valeur est lue au build ; l'instance de prévisualisation est construite avec SITE_PREVIEW=1)
  ...(previewActif() ? { robots: { index: false, follow: false, nocache: true } } : {}),
};

// Refonte (V2) : le territoire commercial est la communication éditoriale ; LinkedIn reste un canal, cité sans définir le produit.
export function generateMetadata() {
  if (!siteV2Actif()) return metadataBase;
  return {
    ...metadataBase,
    title: "Vercéa — L'intelligence de communiquer",
    description: "Votre environnement de travail pour penser, concevoir et piloter votre communication éditoriale, à partir de ce que vous savez.",
    openGraph: { ...metadataBase.openGraph, title: "Vercéa — L'intelligence de communiquer", description: "Bien communiquer commence par bien comprendre : votre environnement de travail pour la communication éditoriale." },
    twitter: { ...metadataBase.twitter, title: "Vercéa — L'intelligence de communiquer", description: "Votre environnement de travail pour penser, concevoir et piloter votre communication éditoriale." },
  };
}

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body className="bg-slate-100 text-gray-900 antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
