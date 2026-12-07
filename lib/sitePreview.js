// Refonte du site commercial (branche feature/vercea-commercial-website-v2) : deux interrupteurs, tous deux ABSENTS en production.
//  - SITE_PREVIEW=1 : environnement de prévisualisation. Toutes les pages du nouveau site s'ouvrent, et le site se déclare non indexable
//    (robots.txt, balise robots, plan du site vide). À poser SEULEMENT sur l'instance de prévisualisation (docker-compose.preview.yml),
//    protégée par un mot de passe au niveau de Caddy : voir docs/site-commercial/PREVISUALISATION.md.
//  - SITE_V2=1 : mise en production du nouveau site, d'un seul geste, après autorisation explicite. Ne jamais la poser avant.
// Sans l'un ni l'autre, le rendu public est strictement celui d'avant la refonte. PUR (aucune lecture de fichier ni de base).
export const previewActif = (env = process.env) => env?.SITE_PREVIEW === "1";
export const siteV2Actif = (env = process.env) => previewActif(env) || env?.SITE_V2 === "1";
// Une page du nouveau site est ouverte si son interrupteur propre est posé, ou si le nouveau site l'est en entier.
export const ouvert = (env, interrupteur) => siteV2Actif(env) || env?.[interrupteur] === "1";
