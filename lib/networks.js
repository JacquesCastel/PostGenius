// Réseaux autres que LinkedIn : règles de chaque réseau, nettoyage des saisies, consigne d'adaptation du texte. Fonctions pures.
export const NETWORKS = {
  instagram: { label: "Instagram", maxChars: 2200, needsImage: true },
  facebook: { label: "Facebook", maxChars: 5000, needsImage: false },
};
export const NETWORK_IDS = Object.keys(NETWORKS);

export function cleanNetworkPost(body) {
  const network = String(body?.network ?? "");
  if (!NETWORKS[network]) return { error: "Réseau inconnu." };
  const text = String(body?.text ?? "").replace(/\r\n/g, "\n").trim();
  if (text.length < 3) return { error: "Le texte est vide." };
  return { network, text: text.slice(0, NETWORKS[network].maxChars) };
}

const RULES = {
  instagram: [
    "Légende Instagram : 2200 caractères au maximum, visée courte (300 à 700).",
    "La première ligne est l'accroche : elle doit donner envie de lire la suite, car Instagram coupe après quelques mots.",
    "Phrases courtes, lignes blanches entre les idées. Pas de lien (il n'est pas cliquable) : si le post en contient un, dis « lien dans le post LinkedIn » ou retire-le.",
    "Termine par 3 à 5 hashtags précis (pas de #love, #instagood), sur une ligne à part.",
  ],
  facebook: [
    "Post Facebook : ton plus direct et plus conversationnel que LinkedIn, 1 à 3 courts paragraphes.",
    "Un lien est possible et utile s'il y en a un dans le post d'origine.",
    "0 à 2 hashtags au maximum, en fin de post.",
  ],
};

// Consigne envoyée à l'IA pour décliner un post LinkedIn sur un autre réseau
export function adaptPrompt(network, text) {
  const n = NETWORKS[network];
  return `Voici un post LinkedIn à décliner pour ${n.label} :
"""
${text}
"""

Réécris-le pour ${n.label}, dans la même voix et avec les mêmes faits, sans rien inventer.
${RULES[network].map((r) => `- ${r}`).join("\n")}
- Pas de tiret cadratin. Pas de formule « Pas pour X, mais pour Y ». Zéro émoji par défaut, deux au maximum.
- Reste fidèle au fond : tu adaptes la forme, pas les idées.

Réponds uniquement avec le texte du post, sans guillemets ni commentaire.`;
}

// Consigne pour la légende d'un réel Instagram, à partir de la description donnée par l'auteur (la vidéo elle-même n'est pas lue).
export const REEL_BRIEF_MIN = 10;
export function reelCaptionPrompt(brief) {
  return `Voici la description d'un réel Instagram, donnée par son auteur :
"""
${String(brief ?? "").slice(0, 1500)}
"""

Écris la légende de ce réel.
- 2200 caractères au maximum, visée courte (150 à 450).
- La première ligne est l'accroche : elle tient en une phrase et donne envie de regarder la vidéo, car Instagram coupe après quelques mots.
- Ensuite 2 à 4 lignes courtes, lignes blanches entre les idées, puis une invitation simple (commenter, enregistrer, partager) si elle est naturelle.
- Termine par 3 à 5 hashtags précis, sur une ligne à part.
- Rien d'inventé : ne cite aucun chiffre, nom, lieu ni résultat qui ne figure pas dans la description. Tu ne vois pas la vidéo : n'en décris pas les images.
- Pas de tiret cadratin. Pas de formule « Pas pour X, mais pour Y ». Zéro émoji par défaut, deux au maximum.

Réponds uniquement avec la légende, sans guillemets ni commentaire.`;
}
