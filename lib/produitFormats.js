// Contenu de la page /produit/formats : images, carrousels et vidéos. Chaque phrase décrit ce que fait le code
// (app/api/image/generate, app/api/image/template, app/api/image/carousel-pdf, app/api/videos, lib/plans.js, app/fonctionnalites/page.js).
import { PLANS } from "./plans.js";

export const REPONSE_FORMATS = "Un post Vercéa n'est pas que du texte. Vous pouvez y joindre une image générée par IA, publier un carrousel en document PDF sur LinkedIn, ou préparer une vidéo avec un plan de tournage et un téléprompteur. Dans tous les cas, vous relisez avant que quoi que ce soit parte.";

export const FORMATS = [
  ["Images générées par IA", [
    "Pour un post, Vercéa rédige un descriptif d'image à partir du texte du post, de votre activité, de votre cible et des couleurs de votre charte graphique. Vous pouvez aussi écrire le vôtre.",
    "L'image est créée avec OpenAI, puis publiée avec le texte du post.",
    `Quota mensuel selon l'offre : ${PLANS.pro.imagesPerMonth} images par mois en ${PLANS.pro.name}, ${PLANS.agence.imagesPerMonth} par client géré en ${PLANS.agence.name}. L'offre ${PLANS.essentiel.name} n'inclut pas d'images IA.`,
  ]],
  ["Carrousels", [
    "Un carrousel est publié sur LinkedIn en document PDF, une slide par page.",
    "Vous composez les slides à partir de modèles aux couleurs de votre charte graphique, d'images générées par IA, de vos propres photos, que vous ajoutez, ordonnez et retirez, au format portrait ou carré, ou d'un PDF que vous ajoutez (exporté de Canva ou de PowerPoint, par exemple) : chaque page devient une slide, au format du PDF. Le texte d'un PDF devient de l'image.",
    "Vous voyez le carrousel page par page, comme dans le fil LinkedIn, avant de publier.",
    "Vous pouvez télécharger le PDF et le relire avant publication.",
  ]],
  ["Vidéos", [
    "Pour un post vidéo, Vercéa écrit le script et prépare un plan de tournage plan par plan : ce que vous dites, ce qu'on voit à l'image, le texte à incruster.",
    "Vous lisez le script face caméra avec le téléprompteur, puis vous importez votre vidéo (200 Mo au plus) : elle est publiée sur LinkedIn avec votre texte.",
    "Un lien YouTube dans le post affiche une carte de lecture. Vercéa ne génère pas la vidéo à votre place : c'est vous qui filmez.",
  ]],
];

export const LIMITES_FORMATS = [
  "Les contrôles de chiffres et de consignes portent sur le texte du post, pas sur le contenu d'une image ou d'une slide : relisez-les.",
  "Une image générée par IA est une illustration : elle ne prouve rien et ne remplace pas une photo réelle quand l'authenticité compte.",
  "Vercéa ne génère pas de vidéo : il prépare le script et le plan de tournage, vous filmez et importez.",
  "Rien n'est publié sans votre geste (ou la validation de votre client, si vous passez par la validation client).",
];

export const FAQ_FORMATS = [
  ["Vercéa génère-t-il des images pour les posts LinkedIn ?", "Oui, avec OpenAI, à partir du texte du post, de votre activité, de votre cible et des couleurs de votre charte. Le descriptif de l'image peut être écrit par vous. L'image est publiée avec le post. Les offres Pro et Agence incluent un quota mensuel d'images ; l'offre Essentiel n'en inclut pas."],
  ["Peut-on publier un carrousel sur LinkedIn avec Vercéa ?", "Oui. Le carrousel est publié en document PDF, une slide par page. Les slides viennent de modèles aux couleurs de votre charte, d'images générées par IA, de vos propres photos (portrait ou carré) ou d'un PDF que vous ajoutez, dont chaque page devient une slide. Vous voyez le carrousel page par page avant de publier et pouvez télécharger le PDF."],
  ["Vercéa crée-t-il des vidéos ?", "Non. Pour un post vidéo, Vercéa écrit le script, prépare un plan de tournage et propose un téléprompteur. Vous filmez, puis vous importez votre vidéo (200 Mo au plus) : elle est publiée sur LinkedIn avec votre texte."],
  ["Les images et les carrousels sont-ils vérifiés comme le texte ?", "Non. Le contrôle des chiffres et le contrôle des consignes portent sur le texte du post. Relisez vos images et vos slides avant de publier."],
  ["Puis-je garder l'identité visuelle de ma marque ?", "Oui. Vous renseignez votre charte graphique (couleurs, logo, police) : elle sert aux modèles de slides et aux couleurs des images générées."],
];
