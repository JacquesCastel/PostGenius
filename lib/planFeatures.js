// Lignes du comparatif des offres, partagées par la page publique /tarifs et la page « Abonnement » de l'application.
// Fichier PUR (aucune dépendance serveur).
import { PLANS, PLAN_IDS } from "./plans.js";
import { SEAT_PRICES } from "./entrepriseSeats.js";

// Lignes du comparatif. value(plan) → true (inclus) | false (non) | "texte"/nombre
export const COMPARE = [
  { label: "Posts générés par mois", value: (p) => (p.postsPerMonth == null ? "Illimité" : `${p.postsPerMonth}`) },
  { label: "Images IA par mois", value: (p) => (p.imagesPerMonth == null ? "Illimité" : p.imagesPerMonth === 0 ? false : p.id === "agence" ? `${p.imagesPerMonth} par client` : p.id === "entreprise" ? `${p.imagesPerMonth} par page, partagées` : `${p.imagesPerMonth}`) },
  { label: "Carrousels publiés en document PDF (modèles à vos couleurs, images IA, vos photos ou votre PDF)", value: () => true },
  { label: "Profil de rédaction (style, contexte)", value: () => true },
  { label: "Base de connaissances (sources déposées)", value: (p) => (p.id === "agence" ? `${p.knowledgeSources} par client` : p.id === "entreprise" ? `${p.knowledgeSources} par page` : `${p.knowledgeSources} sources`) },
  { label: "Publication sur profil personnel", value: () => true },
  { label: "Programmation, calendrier & pilote automatique", value: () => true },
  { label: "9 langues de rédaction & humeur éditoriale", value: () => true },
  { label: "Vidéo : kit de tournage, téléprompteur, import LinkedIn", value: () => true },
  { label: "Interactions LinkedIn (commenter, réagir)", value: () => true },
  { label: "Partager vers Vercéa (liens et textes depuis le téléphone ou le navigateur)", value: () => true },
  { label: "Base de contacts : ajout à la main, statut, notes, filtres et export CSV", value: () => true },
  { label: "Dictée vocale : parlez, le texte est transcrit puis relu (minutes par mois)", value: (p) => (p.voiceMinutesPerMonth == null ? "Illimitée" : p.id === "agence" ? `${p.voiceMinutesPerMonth} min par client` : p.id === "entreprise" ? `${p.voiceMinutesPerMonth} min par page` : `${p.voiceMinutesPerMonth} min`) },
  { label: "Vidéo et audio : transcrits pour « Seconde vie d'un contenu » (minutes par mois)", value: (p) => (p.mediaMinutesPerMonth ? (p.id === "agence" ? `${p.mediaMinutesPerMonth} min par client` : p.id === "entreprise" ? `${p.mediaMinutesPerMonth} min par page, partagées` : `${p.mediaMinutesPerMonth} min`) : false) },
  { label: "Contrôle de forme & réécriture des posts", value: (p) => p.scoring },
  { label: "Campagnes guidées par l'IA", value: (p) => p.campaigns },
  { label: "Seconde vie d'un contenu : article, document, vidéo ou audio transformé en série de posts", value: (p) => p.campaigns },
  { label: "Le coach : ce qui marche chez vous (dès 8 posts mesurés), avec niveau de confiance et créneaux conseillés", value: () => true },
  { label: "Accès par assistant IA (Claude, ChatGPT avec Codex, Claude Code, Cursor) : lecture et brouillons, jamais de publication", value: (p) => p.campaigns },
  { label: "Veille connectée & inspirations", value: (p) => p.veille },
  { label: "Validation avant publication", value: (p) => p.campaigns },
  { label: "Statistiques détaillées", value: (p) => p.campaigns },
  { label: "Page entreprise : publication et statistiques de page", value: (p) => (p.id === "agence" ? "Une par client" : p.id === "entreprise" ? `Jusqu'à ${p.clients} (au-delà, sur contact)` : p.orgPublish ? "1 page" : false) },
  { label: "Clients gérés (une entreprise et sa page par client)", value: (p) => (p.id === "agence" ? `Jusqu'à ${p.clients} (au-delà, sur contact)` : false) },
  { label: "Affectation des clients aux collaborateurs, cloisonnement et notifications d'équipe", value: (p) => p.id === "agence" || p.id === "entreprise" },
  { label: "Utilisateurs", value: (p) => (p.id === "entreprise" ? `${p.users} inclus ; en plus : ${SEAT_PRICES.author} € (auteur) ou ${SEAT_PRICES.validator} € (validateur, lecteur) par mois` : p.users > 1 ? `Jusqu'à ${p.users} (au-delà, sur contact)` : "1 personne") },
  { label: "Rôles (administrateur, éditeur, validateur, lecteur) et circuit de validation interne", value: (p) => p.id === "entreprise", onlyEntreprise: true },
  { label: "Double authentification, que l'organisation peut rendre obligatoire", value: (p) => p.id === "entreprise", onlyEntreprise: true },
  { label: "Journal d'activité : qui a fait quoi, avec export CSV", value: (p) => p.id === "entreprise", onlyEntreprise: true },
  { label: "Tableau de bord de pilotage et bilan mensuel par e-mail", value: (p) => p.id === "entreprise", onlyEntreprise: true },
  { label: "Statistiques de page (impressions…)", value: (p) => (p.orgStats ? true : false) },
  { label: "Module Événements (salons, forums, création sur LinkedIn)", value: (p) => p.events },
  { label: "Support prioritaire", value: (p) => p.id === "agence" || p.id === "entreprise" },
];

// Première offre (dans l'ordre Essentiel < Pro < Agence) qui inclut cette ligne, ou null
export function unlockedBy(row) {
  return PLAN_IDS.find((id) => {
    const v = row.value(PLANS[id]);
    return v !== false && v != null;
  }) ?? null;
}
