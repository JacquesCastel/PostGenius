import { Children } from "react";

// Accroches de la refonte : retour à la ligne après chaque virgule (à partir de la largeur tablette ; sur mobile le texte coule normalement).
// Ne touche qu'aux chaînes ; les éléments (liens, gras) passent tels quels. `actif={false}` rend le texte inchangé.
export default function Accroche({ children, actif = true }) {
  if (!actif) return <>{children}</>;
  const sortie = [];
  Children.toArray(children).forEach((enfant, i) => {
    if (typeof enfant !== "string") { sortie.push(enfant); return; }
    // un segment trop court (< 30 caractères) reste sur la ligne du précédent : pas d'énumération hachée
    const lignes = [];
    enfant.split(/(?<=,) /).forEach((m) => {
      if (lignes.length && lignes[lignes.length - 1].length < 30) lignes[lignes.length - 1] += " " + m;
      else lignes.push(m);
    });
    lignes.forEach((m, j) => {
      sortie.push(j < lignes.length - 1 ? `${m} ` : m); // l'espace garde le texte lisible quand le retour est masqué (mobile) ou lu hors mise en forme
      if (j < lignes.length - 1) sortie.push(<br key={`${i}-${j}`} className="hidden sm:block" />);
    });
  });
  return <>{sortie}</>;
}
