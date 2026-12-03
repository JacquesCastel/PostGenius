// Manifest PWA (Next App Router) — rend Vercéa installable sur le téléphone,
// prérequis aux notifications push (surtout iOS).
export default function manifest() {
  return {
    name: "Vercéa",
    short_name: "Vercéa",
    description: "Votre expertise, vos mots, vos posts LinkedIn.",
    start_url: "/app",
    display: "standalone",
    background_color: "#FFF8F6",
    theme_color: "#C2456F",
    // Menu Partager du téléphone (Android, application installée) : le lien partagé ouvre l'écran « Partager vers Vercéa »
    share_target: { action: "/app/share", method: "GET", params: { title: "title", text: "text", url: "url" } },
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      // PNG : exigés par Android pour proposer l'installation ; le SVG seul ne suffit pas partout
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
