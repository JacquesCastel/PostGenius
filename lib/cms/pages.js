// Pages dont les textes se modifient dans l'administration. Pour en ajouter une : un fichier de textes par défaut (voir accueil.js), la page qui lit
// getTexts("<clé>", DEFAULTS), et une entrée ici.
import { ACCUEIL_DEFAULTS, ACCUEIL_FLEXIBLE, ACCUEIL_LABELS } from "./accueil.js";

export const PAGES = {
  accueil: { title: "Page d'accueil", href: "/", defaults: ACCUEIL_DEFAULTS, flexible: ACCUEIL_FLEXIBLE, labels: ACCUEIL_LABELS },
};
