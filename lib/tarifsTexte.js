// Texte de la page /tarifs lisible telle quelle (par une personne comme par un robot) : ce que comprend chaque offre, et les questions fréquentes.
// Les chiffres viennent de lib/plans.js : une seule source, jamais recopiés à la main. Fichier PUR.
import { PLANS, PLAN_IDS, TRIAL_DAYS, ANNUAL_MONTHS, ANNUAL_OFFER, yearlyPrice, publicPlanIds } from "./plans.js";
import { SEAT_PRICES } from "./entrepriseSeats.js";

const eur = (n) => `${n} € HT`;
const parClient = (p, n, unite) => (p.id === "agence" ? `${n} ${unite} par client` : p.id === "entreprise" ? `${n} ${unite} par page` : `${n} ${unite}`);

// Une phrase par ligne d'inclusion : « Inclus », « Non inclus » ou le chiffre, écrits en toutes lettres.
export function offreEnTexte(id) {
  const p = PLANS[id];
  const inclus = [];
  const absent = [];
  const met = (ok, texte) => (ok ? inclus : absent).push(texte);

  inclus.push(p.postsPerMonth == null ? "posts générés en nombre illimité (dans le cadre d'un usage raisonnable)" : `${p.postsPerMonth} posts générés par mois`);
  if (p.imagesPerMonth) inclus.push(`${parClient(p, p.imagesPerMonth, "images IA par mois")}`); else absent.push("images IA");
  inclus.push(parClient(p, p.knowledgeSources, "sources dans la base de connaissances").replace("sources dans la base de connaissances par client", "sources par client dans la base de connaissances"));
  inclus.push(`dictée vocale : ${parClient(p, p.voiceMinutesPerMonth, "minutes par mois")}`);
  if (p.mediaMinutesPerMonth) inclus.push(`vidéo et audio transcrits pour « Seconde vie d'un contenu » : ${parClient(p, p.mediaMinutesPerMonth, "minutes par mois")}`); else absent.push("vidéo et audio pour « Seconde vie d'un contenu »");
  met(p.scoring, "contrôle de forme et réécriture des posts");
  met(p.campaigns, "campagnes guidées par l'IA et validation avant publication");
  met(p.veille, "veille connectée et inspirations");
  met(p.orgPublish, p.id === "agence" ? "publication et statistiques d'une page entreprise par client" : p.id === "entreprise" ? "publication et statistiques de chaque page entreprise" : "publication et statistiques d'une page entreprise");
  met(p.events, "module Événements");
  if (p.id === "entreprise") {
    inclus.push(`${p.users} utilisateurs inclus, avec rôles (administrateur, éditeur, validateur, lecteur) ; places en plus : ${SEAT_PRICES.author} € HT par mois pour un auteur, ${SEAT_PRICES.validator} € HT par mois pour un validateur ou un lecteur`);
    inclus.push(`${p.clients} pages LinkedIn (au-delà, sur contact), chacune avec son espace`);
    inclus.push("circuit de validation interne, double authentification, journal d'activité avec export CSV, tableau de bord de pilotage et bilan mensuel");
    inclus.push("images IA et minutes de vidéo et d'audio partagées entre les pages");
  } else if (p.users > 1) inclus.push(`jusqu'à ${p.users} utilisateurs (au-delà, sur contact)`); else inclus.push("1 utilisateur");
  if (p.clients && p.id !== "entreprise") inclus.push(`jusqu'à ${p.clients} clients gérés (au-delà, sur contact), avec validation par lien privé et rapport mensuel par client`);
  if (p.id === "agence") inclus.push("support prioritaire");
  return { id, nom: p.name, prix: p.price, inclus, absent };
}

export const OFFRES_TEXTE = PLAN_IDS.map(offreEnTexte);
// Selon l'ouverture de l'achat en ligne de l'Entreprise (ENTREPRISE_EN_VENTE) : les trois offres, ou les quatre
export const offresTexte = (env = process.env) => publicPlanIds(env).map(offreEnTexte);

export const phraseOffre = (o) => `${o.nom}, ${eur(o.prix)} par mois : ${o.inclus.join(" ; ")}.${o.absent.length ? ` Non inclus : ${o.absent.join(", ")}.` : ""}`;

export const faqTarifs = (env = process.env) => {
  const ids = publicPlanIds(env);
  const quatre = ids.includes("entreprise");
  return [
  ["Combien coûte Vercéa ?", `${quatre ? "Quatre" : "Trois"} offres : ${ids.map((id) => `${PLANS[id].name} ${eur(PLANS[id].price)} par mois`).join(", ")}. La facturation annuelle compte ${ANNUAL_MONTHS} mois payés sur 12 (${ANNUAL_OFFER}) : ${ids.map((id) => `${PLANS[id].name} ${eur(yearlyPrice(PLANS[id].price))} par an`).join(", ")}.`],
  ["Puis-je tester Vercéa gratuitement, sans carte bancaire ?", `Oui. L'essai gratuit dure ${TRIAL_DAYS} jours, sans carte bancaire et sans engagement, sur les ${quatre ? "quatre" : "trois"} offres. Au-delà, l'accès aux fonctionnalités nécessite un abonnement payant.`],
  ["Puis-je résilier à tout moment ?", "Oui. L'abonnement est résiliable à tout moment, avec effet en fin de période déjà payée."],
  ["Quelle offre choisir pour publier sur la page entreprise de mon employeur ?", `L'offre ${PLANS.pro.name} (${eur(PLANS.pro.price)} par mois) comprend le profil personnel et une page entreprise, avec les statistiques de page. L'offre ${PLANS.essentiel.name} ne publie que sur le profil personnel.`],
  ["Quelle offre pour gérer les posts de plusieurs clients ?", `L'offre ${PLANS.agence.name} (${eur(PLANS.agence.price)} par mois) : jusqu'à ${PLANS.agence.clients} clients et ${PLANS.agence.users} utilisateurs, un espace par client, la validation de chaque client par lien privé sans compte, et un rapport mensuel par client. Au-delà, sur contact.`],
  ...(quatre ? [["Quelle offre pour une équipe qui valide les posts avant de les publier ?", `L'offre ${PLANS.entreprise.name} (${eur(PLANS.entreprise.price)} par mois) : ${PLANS.entreprise.users} utilisateurs avec des rôles (administrateur, éditeur, validateur, lecteur), ${PLANS.entreprise.clients} pages LinkedIn, un circuit de validation interne, la double authentification, un journal d'activité exportable et un tableau de bord. Place en plus : ${eur(SEAT_PRICES.author)} par mois pour un auteur, ${eur(SEAT_PRICES.validator)} par mois pour un validateur ou un lecteur, facturées au prorata.`]] : []),
  ["Les images sont-elles incluses ?", `Elles ne sont pas incluses dans l'offre ${PLANS.essentiel.name}. L'offre ${PLANS.pro.name} comprend ${PLANS.pro.imagesPerMonth} images IA par mois, l'offre ${PLANS.agence.name} ${PLANS.agence.imagesPerMonth} par client.`],
  ["Que veut dire « illimité » ?", `Les posts générés sont illimités dans les offres Pro, Agence${quatre ? " et Entreprise" : ""}, dans le cadre d'un usage raisonnable. L'offre Essentiel est limitée à 15 posts générés par mois.`],
  ["Y a-t-il un engagement ?", "Non. Les prix affichés sont hors taxes. Les quotas de chaque offre (posts, images, sources, minutes de dictée et de transcription) sont ceux du tableau comparatif."],
];
};
export const FAQ_TARIFS = faqTarifs({});
