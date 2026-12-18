/** @type {import('next').NextConfig} */
const nextConfig = {
  // Build autonome pour Docker (copie minimale dans l'image finale)
  output: "standalone",

  // Ne pas annoncer la technologie du serveur dans chaque réponse
  poweredByHeader: false,

  // Packages avec addons natifs (.node) — exclus du bundle webpack, chargés par Node à l'exécution
  // Le middleware (/api/*) fait tamponner les corps de requêtes : au-delà de 10 Mo par défaut ils sont tronqués, et un envoi d'image
  // (PNG exporté par l'éditeur, import de la médiathèque) échoue en erreur 500. 25 Mo couvre les plafonds des routes d'image (12 Mo base64, 10 Mo).
  experimental: { middlewareClientMaxBodySize: "25mb" },

  serverExternalPackages: ["@resvg/resvg-js", "satori", "sharp"],

  // Les fonts @fontsource sont lues via fs.readFileSync (chemin dynamique) :
  // le tracing du build standalone ne les détecte pas. On les inclut explicitement
  // pour toutes les routes, sinon ENOENT en prod.
  outputFileTracingIncludes: {
    "/**/*": ["./node_modules/@fontsource/**/files/*-latin-*-normal.woff"],
  },

  // /api/generate est servi par l'enveloppe qui applique les règles de rédaction après le moteur (app/api/generate-regles).
  // Le middleware voit l'adresse d'origine : session, limites de débit et registre de consommation restent ceux de /api/generate.
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/api/generate", destination: "/api/generate-regles" },
        // /blog/<adresse>.md : version Markdown d'un article (adresses d'articles : minuscules, chiffres et tirets).
        // Avant les pages : sinon la route dynamique /blog/[slug] reçoit « <adresse>.md » et répond 404.
        { source: "/blog/:slug([a-z0-9-]+)\\.md", destination: "/blog/:slug/md" },
      ],
    };
  },

  async headers() {
    return [
      // Pages privées ou à lien secret : jamais indexées
      ...["/app", "/valider/:path*", "/rapport/:path*", "/reset-password"].map((source) => ({
        source,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" }, // micro : dictée vocale de l'application (le site ne l'utilise qu'après un clic de l'utilisateur)
          // HTTPS imposé aux navigateurs pendant 1 an (le site n'est servi qu'en HTTPS ; pas de sous-domaines ni de « preload » : réversible)
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
    ];
  },
};

export default nextConfig;
