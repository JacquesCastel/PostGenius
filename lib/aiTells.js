// Détection des tics d'écriture « IA » dans un texte généré (français). PUR : client comme serveur.
// Sert à la passe de correction automatique de /api/generate : si le texte en contient, il est repris une fois, passage par passage.
// Heuristique volontairement prudente : mieux vaut laisser passer un tic que réécrire un texte correct.

const EMOJI = /\p{Extended_Pictographic}/u;
// Mots qui ouvrent les éléments d'une série parallèle (prépositions et « ce qui / ce que ») ; les articles seuls (« les clients, les équipes… ») ne comptent pas
const START_WORDS = new Set(["à", "au", "aux", "dans", "de", "du", "sur", "par", "pour", "avec", "en", "ce"]);
const norm = (s) => String(s || "").replace(/[’]/g, "'");

const NEGATION = [
  /\bce n'est (?:pas|jamais) [^.!?\n]{3,140}?\s*[:.;,—–-]\s*(?:c'est|il s'agit|mais)\b/iu,
  /\bil ne s'agit (?:pas|jamais) (?:de|d')[^.!?\n]{2,120}?(?:,|;|:|\.)?\s*(?:mais|c'est|il s'agit)\b/iu,
  /\bpas (?:pour|de|d'|un|une|le|la|les) [^.!?\n]{2,100}?,\s*mais (?:pour|de|d'|un|une|le|la|les)\b/iu,
  /\b(?:ne|n')\s?(?:est|sont|se résume|tient|dépend)\s?(?:pas|jamais)\b[^.!?\n]{2,120}?[.:;]\s*c'est\b/iu,
  /\bdans (?:la|le|les|l')[^.!?\n]{3,80}\bpas dans (?:la|le|les|l')/iu,
];
const CALQUES = [
  [/\bconstruit(?:e|s|es)? sur (?:la|le|les|l')/iu, "calque de l'anglais « builds on » : « s'appuie sur »"],
  [/\badresser (?:un|une|le|la|les|ce|cette|ces) /iu, "calque « to address » : « traiter »"],
  [/\bsupporter (?:un|une|le|la|les|votre|notre) (?:démarche|projet|équipe|stratégie|croissance)/iu, "calque « to support » : « soutenir »"],
  [/\bses personnes\b/iu, "calque « its people » : « ses équipes », « ses collaborateurs »"],
];

function sentences(paragraph) { return norm(paragraph).split(/(?<=[.!?])\s+/u).filter(Boolean); }

function tripletIn(sentence) {
  const segs = sentence.split(/\s*[,;]\s*|\s+et\s+/u).map((x) => x.trim()).filter(Boolean);
  if (segs.length < 3) return null;
  const first = (x) => x.split(/\s+/u)[0].toLowerCase().replace(/[^\p{L}']/gu, "");
  // Les deux derniers éléments commencent par le même mot ; le premier élément de la série le contient (« …tient à la qualité, à ce que…, à ce qui… »)
  for (let i = 0; i + 2 < segs.length; i++) {
    const b = first(segs[i + 1]), c = first(segs[i + 2]);
    if (b && b === c && START_WORDS.has(b) && new RegExp(`(^|\\s)${b}(\\s|$)`, "iu").test(segs[i])) return segs.slice(i, i + 3).join(", ");
  }
  return null;
}

export function detectAiTells(text) {
  const t = norm(text);
  const tells = [];
  if (!t.trim()) return tells;
  for (const re of NEGATION) { const m = t.match(re); if (m) { tells.push({ kind: "negation", quote: m[0].slice(0, 160), hint: "négation puis affirmation : dis directement ce qui est" }); break; } }
  for (const para of t.split(/\n\s*\n/u)) for (const s of sentences(para)) { const q = tripletIn(s); if (q) tells.push({ kind: "triplet", quote: q.slice(0, 160), hint: "série de trois tournures parallèles : n'en garde qu'une ou deux, reformule le reste" }); }
  for (const [re, hint] of CALQUES) { const m = t.match(re); if (m) tells.push({ kind: "calque", quote: m[0], hint }); }
  // Émoji au milieu d'une ligne (suivi de texte), ou plus de deux émojis dans le post
  for (const line of t.split("\n")) { const m = line.match(/\p{Extended_Pictographic}️?\s*(?=\p{L})/u); if (m) { tells.push({ kind: "emoji", quote: line.slice(Math.max(0, line.indexOf(m[0]) - 30), line.indexOf(m[0]) + 30), hint: "émoji au milieu du texte : retire-le" }); break; } }
  const emojis = (t.match(/\p{Extended_Pictographic}/gu) || []).length;
  if (emojis > 2) tells.push({ kind: "emoji", quote: `${emojis} émojis`, hint: "trop d'émojis : 2 au maximum, en fin de post ; zéro est préférable" });
  return tells;
}

// Consigne de reprise : on ne touche qu'aux passages repérés
export function repairPrompt(text, tells) {
  const list = tells.map((x, i) => `${i + 1}. « ${x.quote} » (${x.hint})`).join("\n");
  return `Voici un post LinkedIn :
"""
${text}
"""

Il contient des tournures typiques d'un texte écrit par une IA :
${list}

Réécris UNIQUEMENT ces passages pour qu'ils sonnent naturel, en français courant, comme on parle à un client en rendez-vous. Ne change ni le sens, ni la voix (« je » ou « nous »), ni la longueur à plus de 10 %. N'ajoute aucun fait, chiffre ou exemple. N'utilise ni tiret cadratin, ni « Ce n'est pas X, c'est Y », ni série de trois éléments parallèles. Garde les paragraphes, les hashtags et le reste du texte à l'identique.
Réponds uniquement par le JSON : {"text": "le post complet"}`;
}
