// Page privée (lien secret) : ni indexée ni suivie
export const metadata = { title: "Relecture d'un post — Vercéa", robots: { index: false, follow: false } };

export default function Layout({ children }) {
  return children;
}
