// Éléments de référencement (balise <title> et description) des pages publiques : valeurs PAR DÉFAUT, telles que la refonte les sert aujourd'hui.
// L'administration (« Référencement ») enregistre des remplacements (lib/cms/seo.js) ; une page sans remplacement garde le texte de son code.
// Chaque page de cette liste applique les remplacements avec withSeo(chemin, sesMétadonnées) ; scripts/cms-seo.test.mjs vérifie que ces valeurs
// par défaut sont bien celles que la page déclare (elles ne doivent pas dériver).
import { BRAND_NAME } from "../brand.js";
import { TRIAL_DAYS } from "../plans.js";
import { pick } from "../access.js";

const essai = pick("Accès sur invitation pendant la bêta fermée.", "14 jours d'essai gratuit, sans carte bancaire.");

export const SEO_PAGES = [
  { path: "/", label: "Accueil", title: `${BRAND_NAME} — L'intelligence de communiquer`, description: `${BRAND_NAME}, un environnement de travail pour la communication éditoriale : mobilisez vos connaissances, vos expertises et vos convictions pour des prises de parole singulières et pertinentes.` },
  { path: "/produit", label: "Produit", title: `Produit — ${BRAND_NAME}`, description: "Un environnement de travail pour la communication éditoriale : connaissance, orientation, conception, production et contrôle, pilotage. Cinq pôles qui partent de ce que vous savez." },
  { path: "/produit/methode", label: "Méthode", title: `Comment l'outil fonctionne — ${BRAND_NAME}`, description: "Pour chaque étape, ce que fait l'IA, ce que vérifie un code que l'on peut lire, et ce que vous décidez." },
  { path: "/produit/verification", label: "Chiffres à vérifier", title: `Chiffres à vérifier — ${BRAND_NAME}`, description: "Vercéa compare les chiffres de vos contenus aux informations fournies et signale les écarts détectés pour faciliter votre relecture. Ce que le contrôle fait, et ce qu'il ne fait pas." },
  { path: "/fonctionnalites", label: "Fonctionnalités", title: `Fonctionnalités — ${BRAND_NAME}`, description: "Dictée vocale, base de connaissances, seconde vie d'un contenu (article, document, vidéo), campagnes guidées, coach, accès par assistant IA (Claude, ChatGPT), suivi de contacts, veille, images et vidéos, programmation, statistiques, équipe et clients : toutes les fonctions de Vercéa." },
  { path: "/comment-ca-marche", label: "Comment ça marche", title: `Comment ça marche — ${BRAND_NAME}`, description: "De l'inscription à la statistique : vous déposez votre matière et fixez votre voix, Vercéa rédige à partir de vos faits, puis programme et publie après votre accord." },
  { path: "/scoring", label: "Contrôle de forme", title: `Le contrôle de forme — ${BRAND_NAME}`, description: `Comment ${BRAND_NAME} contrôle la forme de vos posts LinkedIn : une note sur 100, sept critères à règles fixes, le même texte obtenant toujours la même note. Un indicateur de mise en forme, pas une prévision de vues.` },
  { path: "/tarifs", label: "Tarifs", title: `Tarifs — ${BRAND_NAME}`, description: `Trois offres pour votre communication éditoriale : Essentiel, Pro et Agence. ${essai}` },
  { path: "/consultants-experts", label: "Consultants et experts", title: `Consultants et experts — ${BRAND_NAME}`, description: `Votre expertise mérite d'être entendue. ${BRAND_NAME} vous aide à mobiliser vos connaissances, vos convictions et votre expérience pour développer des prises de parole singulières.` },
  { path: "/agences", label: "Agences", title: `Pour les agences — ${BRAND_NAME}`, description: `Faites de votre connaissance client le socle de chaque prise de parole. ${BRAND_NAME} : un environnement de travail éditorial pour les agences de communication, avec un espace par client. ${TRIAL_DAYS} jours d'essai gratuit.` },
  { path: "/entreprises", label: "Entreprises", title: `Pour les entreprises — ${BRAND_NAME}`, description: `Faites parler les savoir-faire de votre organisation. ${BRAND_NAME} recrute des organisations pour un programme pilote autour du capital de connaissances et de la communication éditoriale.` },
  { path: "/preuves", label: "Preuves", title: `Preuves — ${BRAND_NAME}`, description: "La confiance se construit sur des preuves : protocole figé avant, textes publiés en entier, limites écrites." },
  { path: "/preuves/test-e4", label: "Test E4", title: `Test E4 : une IA invente-t-elle des faits ? — ${BRAND_NAME}`, description: "Dix sujets fictifs, une génération par cas, un seul classeur. Résultats, limites et tout ce qui ne nous avantage pas." },
  { path: "/demonstrations", label: "Démonstrations", title: `Démonstrations — ${BRAND_NAME}`, description: "Voir une connaissance devenir une prise de parole : deux scénarios préparés, un pour l'expert, un pour l'agence, avec des données fictives signalées comme telles." },
  { path: "/a-propos", label: "À propos", title: `À propos — ${BRAND_NAME}`, description: "Bien communiquer commence par bien comprendre : notre conviction, ce qui guide Vercéa, notre exigence de fiabilité et qui est derrière." },
  { path: "/contact", label: "Contact", title: `Contact — ${BRAND_NAME}`, description: `Une question sur ${BRAND_NAME}, une démonstration, l'offre Agence ou le programme pilote Entreprise ? Parlons de votre communication éditoriale.` },
  { path: "/blog", label: "Blog", title: `Blog — ${BRAND_NAME}`, description: "Conseils et stratégies pour réussir sur LinkedIn : contenu, campagnes, régularité et engagement." },
  { path: "/securite", label: "Sécurité", title: `Sécurité et confidentialité — ${BRAND_NAME}`, description: "Où sont hébergées vos données, comment elles sont protégées, ce que Vercéa peut et ne peut pas faire avec LinkedIn et avec les assistants IA." },
  { path: "/cgu", label: "Conditions générales", title: `Conditions générales d'utilisation — ${BRAND_NAME}`, description: "" },
  { path: "/confidentialite", label: "Confidentialité", title: `Politique de confidentialité — ${BRAND_NAME}`, description: "" },
  { path: "/mentions-legales", label: "Mentions légales", title: `Mentions légales — ${BRAND_NAME}`, description: "" },
  { path: "/legal", label: "Informations légales", title: `Informations légales — ${BRAND_NAME}`, description: "Mentions légales, conditions générales d'utilisation et politique de confidentialité." },
  { path: "/privacy-policy", label: "Privacy Policy (anglais)", title: `Privacy Policy — ${BRAND_NAME}`, description: `How ${BRAND_NAME} collects, uses and protects personal data, including data received from LinkedIn.` },
];

export const SEO_PATHS = SEO_PAGES.map((p) => p.path);
