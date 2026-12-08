// Nouvelle page d'accueil (maquette « Accueil ») : l'ancienne reste affichée tant que SITE_ACCUEIL=1 n'est pas posé.
// Raison : l'accueil est la page la plus vue ; son texte change (accroche, structure) et il présente des preuves qui doivent exister.
import { ouvert, siteV2Actif } from "./sitePreview.js";
export const accueilV2Ouvert = (env = process.env) => ouvert(env, "SITE_ACCUEIL");
// Accueil de la refonte (HomeV3) : seulement avec SITE_V2=1 ou en prévisualisation ; sinon l'accueil d'avant reste servi, inchangé.
export const accueilV3Ouvert = (env = process.env) => siteV2Actif(env);
