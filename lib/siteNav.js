// Navigation du nouveau style : un lien n'existe que si sa page est ouverte. PUR (aucune lecture de base ni de fichier serveur).
import { aProposOuvert, legalOuvert } from "./siteInstitutionnel.js";
import { champsManquants, A_PROPOS } from "./aPropos.js";
import { ouvert, siteV2Actif } from "./sitePreview.js";

// État d'ouverture de chaque page. legalTextes : textes des trois pages légales (lus par l'appelant, seulement si SITE_LEGAL=1).
export function pagesOuvertes({ env = process.env, legalTextes = [], aPropos = A_PROPOS } = {}) {
  return {
    produit: ouvert(env, "SITE_PRODUIT"),
    preuves: ouvert(env, "SITE_PREUVES"),
    apropos: aProposOuvert(env, champsManquants(aPropos)),
    legal: legalOuvert(env, legalTextes),
    agences: ouvert(env, "SITE_AGENCES"),
    // Refonte du site commercial : absentes (false) tant que ni SITE_V2 ni SITE_PREVIEW ni l'interrupteur propre ne sont posés
    consultants: ouvert(env, "SITE_CONSULTANTS"),
    demos: ouvert(env, "SITE_DEMOS"),
    entreprises: ouvert(env, "SITE_ENTREPRISES"),
    v2: siteV2Actif(env),
  };
}

// En-tête. « Produit » remplace « Fonctionnalités » (la page qu'il doit remplacer) dès qu'il est ouvert.
// Tout le nouveau site ouvert : repli des composants clients qui ne peuvent pas lire les interrupteurs du serveur (écran de connexion).
export const TOUT_OUVERT = { produit: true, preuves: true, apropos: true, legal: true };
// Repli du nouveau site en production (SITE_V2=1) pour les composants clients (écran de connexion) : mêmes pages, même ordre que le gabarit serveur.
// « legal » ouvert : le pied pointe vers la page unique /legal (en production, elle est ouverte).
export const OUVERT_V2 = { produit: true, preuves: true, apropos: true, legal: true, agences: true, consultants: true, demos: true, entreprises: true, v2: true };

// Entrée à sous-menu : [href de repli, libellé, [[href, libellé], …]]. Le rendu (components/SiteHeader.js) ouvre le sous-menu.
export function navEntete(o) {
  if (o.v2) return navEnteteV2(o);
  return [
    o.produit ? ["/produit", "Produit"] : ["/fonctionnalites", "Fonctionnalités"],
    ...(o.preuves ? [["/preuves", "Preuves"]] : []),
    ["/tarifs", "Tarifs"],
    ["/blog", "Blog"],
    ...(o.apropos ? [["/a-propos", "À propos"]] : []),
    ["/contact", "Contact"],
  ];
}

// Refonte : Produit · Pour qui · Démonstrations · Preuves · Tarifs · Blog · Contact. « Pour qui » présente Expert, Agence, Entreprise,
// dans cet ordre, et seulement les pages ouvertes.
export function pourQui(o) {
  return [
    ...(o.consultants ? [["/consultants-experts", "Expert"]] : []),
    ...(o.agences ? [["/agences", "Agence"]] : []),
    ...(o.entreprises ? [["/entreprises", "Entreprise"]] : []),
  ];
}
function navEnteteV2(o) {
  const univers = pourQui(o);
  return [
    o.produit ? ["/produit", "Produit"] : ["/fonctionnalites", "Fonctionnalités"],
    ...(univers.length ? [[univers[0][0], "Pour qui", univers]] : []),
    ...(o.demos ? [["/demonstrations", "Démonstrations"]] : []),
    ...(o.preuves ? [["/preuves", "Preuves"]] : []),
    ["/tarifs", "Tarifs"],
    ["/blog", "Blog"],
    ...(o.apropos ? [["/a-propos", "À propos"]] : []),
    ["/contact", "Contact"],
  ];
}

// En-tête « verre » de l'accueil : cinq entrées au plus (Produit, Pour qui, Démonstrations, Tarifs, Blog). Preuves, À propos et Contact restent dans le pied de page.
const ENTREES_VERRE = ["Produit", "Fonctionnalités", "Pour qui", "Démonstrations", "Tarifs", "Blog"];
export const navEnteteVerre = (o) => navEntete(o).filter(([, libelle]) => ENTREES_VERRE.includes(libelle));

// Pied de page : colonnes de liens
export function colonnesPied(o) {
  return {
    produit: [
      ...(o.produit
        ? [["/produit", "Produit"], ["/produit/fonctionnalites", "Fonctionnalités"], ["/produit/methode", "Comment l'outil fonctionne"], ["/produit/validation-client", "Validation client"], ["/produit/verification", "Chiffres à vérifier"], ["/produit/fiabilite", "Fiabilité"], ["/produit/formats", "Images et vidéos"]]
        : [["/fonctionnalites", "Fonctionnalités"], ["/comment-ca-marche", "Comment ça marche"]]),
      ["/scoring", "Contrôle de forme"],
      ...(o.v2 ? pourQui(o).map(([h, l]) => [h, `Pour qui : ${l}`]) : o.agences ? [["/agences", "Pour les agences"]] : []),
      ...(o.v2 && o.demos ? [["/demonstrations", "Démonstrations"]] : []),
      ["/tarifs", "Tarifs"],
    ],
    ressources: [...(o.preuves ? [["/preuves", "Preuves"], ["/preuves/test-e4", "Test E4"]] : []), ["/blog", "Blog"], ["/contact", "Contact"]],
    societe: o.apropos ? [["/a-propos", "À propos"]] : [],
    legal: [
      ...(o.legal
        ? o.v2 ? [["/legal#mentions", "Mentions légales"], ["/legal#cgu", "CGU"], ["/legal#confidentialite", "Confidentialité"]] : [["/legal", "Informations légales"]]
        : [["/mentions-legales", "Mentions légales"], ["/cgu", "CGU"], ["/confidentialite", "Confidentialité"]]),
      ["/securite", "Sécurité"],
      ["/privacy-policy", "Privacy Policy"],
    ],
  };
}

// Pages ajoutées au plan du site : seulement celles qui sont ouvertes
export function pagesPlanDuSite(o) {
  return [
    ...(o.produit ? [["/produit", 0.9], ["/produit/fonctionnalites", 0.9], ["/produit/methode", 0.7], ["/produit/validation-client", 0.8], ["/produit/verification", 0.7], ["/produit/fiabilite", 0.8], ["/produit/formats", 0.8]] : []),
    ...(o.preuves ? [["/preuves", 0.8], ["/preuves/test-e4", 0.8]] : []),
    ...(o.apropos ? [["/a-propos", 0.5]] : []),
    ...(o.legal ? [["/legal", 0.3]] : []),
    ...(o.agences ? [["/agences", 0.7]] : []),
    ...(o.consultants ? [["/consultants-experts", 0.8]] : []),
    ...(o.entreprises ? [["/entreprises", 0.6]] : []),
    ...(o.demos ? [["/demonstrations", 0.7]] : []),
  ];
}
