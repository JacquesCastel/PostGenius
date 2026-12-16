// Contenu de la page /produit/fiabilite. Chaque phrase renvoie à un fait vérifié dans le code (docs/site/fonctionnement-faits-verifies.md,
// lib/figureCheck.js, lib/consigneRules.js, lib/knowledgeText.js, lib/linkedinRules.js, lib/footer-pages.js). Ne rien y promettre que le code ne fait pas.

export const REPONSE_FIABILITE = "Pas les yeux fermés, et nous ne vous le demandons pas. Vercéa donne à l'IA vos sources et des règles strictes, contrôle par du code ce qui peut l'être (chiffres, consignes, forme), puis vous laisse relire et décider. Il ne garantit pas l'exactitude d'un post : c'est vous qui publiez.";

export const ETAPES_FIABILITE = [
  ["Avant l'écriture : vos sources, pas celles de l'IA", "Vous déposez vos documents, liens et notes. L'IA en tire résumé, thèmes et faits, et un fait n'est conservé que si tous ses nombres figurent dans le texte de la source : ce contrôle est fait par le code, pas par l'IA. Au moment d'écrire, seules les sources utiles au sujet sont transmises."],
  ["À l'écriture : des règles données à l'IA", "L'IA a pour consigne de ne jamais inventer de nom, de chiffre, de statistique ou de fait présenté comme réel, de reprendre uniquement ce que disent les sources sans les déformer ni les arrondir, et de n'affirmer aucune de deux informations contradictoires. Ce sont des instructions, pas des garanties : c'est pourquoi l'étape suivante existe."],
  ["Après l'écriture : des contrôles faits par du code", "Les nombres du post absents des informations que vous avez fournies sont signalés sous le post. Vos consignes (zéro émoji, nombre maximal de hashtags, mots à éviter, longueur maximale, tutoiement ou vouvoiement) sont comparées au texte, et l'écart est montré, jamais corrigé en silence. Chaque post affiche aussi les sources réellement utilisées."],
  ["À la fin : c'est vous qui décidez", "Vous lisez, corrigez, programmez ou publiez. Rien n'est publié sans votre geste, et un assistant IA connecté ne peut ni programmer ni publier. Pour un client d'agence, le post part après sa validation (lien privé). Seule exception, désactivée par défaut : le pilote automatique, que vous activez vous-même."],
];

export const LIMITES_FIABILITE = [
  "Il ne garantit pas qu'un chiffre est exact : il signale ceux qui sont absents de vos informations.",
  "Il ne contrôle ni les noms propres, ni les citations, ni les études citées.",
  "Il ne contrôle par du code que certaines consignes explicites (émojis, hashtags, mots à éviter, longueur, tutoiement ou vouvoiement) : les consignes de ton, d'angle et de style sont transmises à l'IA, sans vérification par le code.",
  "Il ne cite pas ses sources dans le texte du post : elles sont affichées à côté.",
  "Il ne prédit ni les vues, ni les réactions.",
  "Il n'a pas de certification de sécurité (SOC 2, ISO 27001) : nous préférons vous le dire.",
];

export const FAQ_FIABILITE = [
  ["Vercéa peut-il inventer un chiffre ou une citation ?", "L'IA a pour consigne de ne rien inventer, mais c'est une instruction, pas une garantie. Pour les chiffres, un contrôle par du code signale ceux qui ne figurent pas dans les informations que vous avez fournies. Les citations et les noms propres ne sont pas contrôlés : relisez-les."],
  ["Qui est responsable de ce qui est publié ?", "Vous. Vercéa propose, contrôle ce qu'il peut et signale ; la décision de publier vous revient, ou à votre client si vous passez par la validation client."],
  ["Les sources sont-elles citées dans le post ?", "Non. Elles ne sont pas écrites dans le texte, mais le post s'accompagne de la liste des sources réellement utilisées. Quand vous réutilisez un contenu qui n'est pas le vôtre, Vercéa reformule les idées et place la source en premier commentaire du post."],
  ["Mes données servent-elles à d'autres clients ?", "Non. Vous seul voyez votre compte, et les données d'un client ne sont jamais montrées à un autre. Les textes sont rédigés avec Anthropic, les images et la transcription vocale avec OpenAI, qui ne reçoivent que ce qui est nécessaire pour produire votre contenu."],
  ["Où sont hébergées mes données ?", "En Europe : l'application chez Hetzner, en Allemagne, et la base de données chez Neon, dans la région Union européenne (Francfort). Les accès LinkedIn sont chiffrés, et vous pouvez effacer toutes les données LinkedIn en un clic."],
  ["Que se passe-t-il si une alerte me semble fausse ?", "Vous décidez. Les signalements sont indicatifs : vous pouvez corriger, ajouter la source manquante ou garder le texte tel quel."],
];
