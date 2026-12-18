// Contenu de la page /produit/fonctionnalites : toutes les fonctionnalités, par pôle. L'offre qui ouvre chaque fonction est LUE dans
// lib/planFeatures.js (COMPARE) et lib/plans.js : elle ne s'écrit pas à la main. Les lignes sans offre (« null ») n'ont pas de ligne
// dans le comparatif ; elles ne portent pas d'étiquette. Aucune fonction désactivée n'est citée (scripts/promesses-desactivees.test.mjs).
import { COMPARE, unlockedBy } from "./planFeatures.js";
import { PLANS } from "./plans.js";

// [texte affiché, libellé exact de la ligne du comparatif ou null]
export const GROUPES = [
  { id: "connaissance", titre: "Connaissance", intro: "Réunir ce que vous savez, une fois pour toutes.", items: [
    ["Base de connaissances : documents, liens et notes. Rien n'est retenu sans votre clic.", "Base de connaissances (sources déposées)"],
    ["Dictée vocale : le texte est transcrit puis relu, l'enregistrement n'est pas conservé.", "Dictée vocale : parlez, le texte est transcrit puis relu (minutes par mois)"],
    ["Partage depuis le téléphone ou le navigateur : un lien ou un texte arrive directement dans Vercéa.", "Partager vers Vercéa (liens et textes depuis le téléphone ou le navigateur)"],
    ["Seconde vie d'un contenu : un article, un document, une vidéo ou un audio devient une série de posts.", "Seconde vie d'un contenu : article, document, vidéo ou audio transformé en série de posts"],
    ["Profil de rédaction : activité, cible, ton, mots à privilégier ou à éviter.", "Profil de rédaction (style, contexte)"],
  ] },
  { id: "orientation", titre: "Orientation éditoriale", intro: "Savoir quoi dire, et pourquoi.", items: [
    ["Copilote éditorial : des sujets avec leur angle et la raison de leur pertinence ; vous jugez, vous choisissez.", null],
    ["Piliers éditoriaux, pour tenir une ligne dans la durée.", null],
    ["Veille connectée et inspirations.", "Veille connectée & inspirations"],
    ["Coach : ce qui marche chez vous, dès 8 posts mesurés, avec le nombre de posts et un niveau de confiance ; créneaux conseillés.", "Le coach : ce qui marche chez vous (dès 8 posts mesurés), avec niveau de confiance et créneaux conseillés"],
  ] },
  { id: "conception", titre: "Conception", intro: "Donner une cohérence à vos prises de parole.", items: [
    ["Campagnes guidées : une série cohérente, validée sur un exemple avant d'être déclinée.", "Campagnes guidées par l'IA"],
    ["Neuf langues de rédaction et humeur éditoriale.", "9 langues de rédaction & humeur éditoriale"],
    ["Plusieurs variantes d'un même texte, pour choisir plutôt que subir.", null],
  ] },
  { id: "production", titre: "Production : texte et visuels", intro: "Un post à votre voix, avec le format qui convient.", items: [
    ["Rédaction de posts à partir de vos sources et de votre profil, à relire avant utilisation.", "Posts générés par mois"],
    ["Retouche, variantes et réécriture ciblée de l'accroche, du corps ou de la signature.", null],
    ["Images générées par IA, à partir du texte du post et de votre charte graphique.", "Images IA par mois"],
    ["Carrousels publiés en document PDF : modèles à vos couleurs, images IA, vos propres photos ou un PDF que vous ajoutez (une page = une slide), avec un aperçu page par page comme dans LinkedIn.", "Carrousels publiés en document PDF (modèles à vos couleurs, images IA, vos photos ou votre PDF)"],
    ["Vidéo : script, plan de tournage, téléprompteur, import de votre vidéo (200 Mo au plus).", "Vidéo : kit de tournage, téléprompteur, import LinkedIn"],
    ["Sondages LinkedIn et mentions de pages et de personnes.", null],
  ] },
  { id: "controle", titre: "Contrôle", intro: "Deux contrôles complètent votre relecture, sans la remplacer.", items: [
    ["Chiffres à vérifier : les nombres absents de vos informations sont signalés sous le post.", null],
    ["Vos consignes (émojis, hashtags, mots à éviter, longueur, tutoiement) comparées à chaque post.", null],
    ["Contrôle de forme : une note sur 100 sur sept critères à règles fixes, et réécriture. Il note la mise en forme, pas la pertinence.", "Contrôle de forme & réécriture des posts"],
  ] },
  { id: "pilotage", titre: "Publication et pilotage", intro: "Vous gardez la main, de la programmation aux résultats.", items: [
    ["Publication sur votre profil LinkedIn, avec l'autorisation officielle de LinkedIn.", "Publication sur profil personnel"],
    ["Programmation, calendrier, et pilote automatique (désactivé par défaut).", "Programmation, calendrier & pilote automatique"],
    ["Validation avant publication.", "Validation avant publication"],
    ["Page entreprise : publication et statistiques de page.", "Page entreprise : publication et statistiques de page"],
    ["Statistiques détaillées de vos posts.", "Statistiques détaillées"],
    ["Module Événements : salons et forums, création des posts de présence.", "Module Événements (salons, forums, création sur LinkedIn)"],
    ["Suivi de contacts : ajout à la main, statut, notes, filtres et export.", "Base de contacts : ajout à la main, statut, notes, filtres et export CSV"],
  ] },
  { id: "equipe", titre: "Équipe, clients et assistants IA", intro: "Travailler à plusieurs, ou depuis votre assistant.", items: [
    ["Clients gérés : un espace par client, avec son profil, ses sources et ses posts.", "Clients gérés (une entreprise et sa page par client)"],
    ["Affectation des clients aux collaborateurs, cloisonnement et notifications d'équipe.", "Affectation des clients aux collaborateurs, cloisonnement et notifications d'équipe"],
    ["Validation client par lien privé, sans compte pour le client.", "Clients gérés (une entreprise et sa page par client)"],
    ["Accès par assistant IA (Claude, ChatGPT avec Codex, Claude Code, Cursor) : lecture et brouillons, jamais de publication.", "Accès par assistant IA (Claude, ChatGPT avec Codex, Claude Code, Cursor) : lecture et brouillons, jamais de publication"],
    ["Support prioritaire.", "Support prioritaire"],
  ] },
];

// Étiquette d'offre d'une ligne : « Dès l'offre Pro », « Offre Agence », ou null (disponible dans toutes les offres ou ligne sans comparatif)
export function offreDe(libelle) {
  if (!libelle) return null;
  const row = COMPARE.find((r) => r.label === libelle);
  if (!row) throw new Error(`Ligne introuvable dans le comparatif : ${libelle}`);
  const id = unlockedBy(row);
  if (!id || id === "essentiel") return null;
  return id === "agence" ? `Offre ${PLANS.agence.name}` : `Dès l'offre ${PLANS[id].name}`;
}
