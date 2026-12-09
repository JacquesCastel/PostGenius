// Compilateur : traduit un profil de rédaction validé en consignes fixes et non ambiguës pour le modèle de rédaction. PUR et déterministe.
// Chaque valeur du profil correspond à un texte écrit une fois pour toutes (jamais « ton 0,7 » : une consigne mesurable).
import { validateWritingProfile } from "./schema.js";

export const BLOCK_START = "<<<RÈGLES ÉDITORIALES VERCÉA (générées, ne pas modifier à la main)";
export const BLOCK_END = "FIN DES RÈGLES ÉDITORIALES VERCÉA>>>";
export const MAX_COMPILED_CHARS = 4500;

export const TONE_BLOCKS = [
  "Registre institutionnel et analytique. Phrases de 15 à 25 mots. Aucune anecdote personnelle, aucune interpellation du lecteur. Le fait d'abord, l'analyse ensuite.",
  "Registre professionnel posé. Aucune familiarité. Une seule observation concrète tirée du matériau.",
  "Registre équilibré. Alterne phrases courtes et phrases longues. Une anecdote ou un cas concret tiré du matériau.",
  "Registre direct. Phrases courtes. Une scène ou un détail vécu tiré du matériau. Une adresse au lecteur au plus.",
  "Registre incarné et conversationnel. Phrases courtes, ancrées dans le vécu de l'auteur. Hésitations et nuances permises. Aucun jargon que l'auteur n'emploierait pas à l'oral.",
];

const PERSONA = {
  je: () => "Écris à la première personne du singulier. N'écris jamais « nous » pour désigner l'auteur.",
  nous: (p) => `Écris à la première personne du pluriel, au nom de ${p.persona.entityName ?? "l'organisation"}. N'écris jamais « je ».`,
  tierce: (p) => `Écris à la troisième personne, en nommant ${p.persona.entityName}. N'écris ni « je » ni « nous ».`,
};

const EMOJI = {
  none: () => "Aucun emoji, aucun pictogramme décoratif (✔, ➡, ★).",
  symbols: (p) => `Aucun emoji. Seuls ces symboles sont autorisés : ${p.emoji.symbolsAllowed.join(" ") || "(aucun)"}.`,
  moderate: (p) => `${p.emoji.maxPerPost} emoji${p.emoji.maxPerPost > 1 ? "s" : ""} au maximum, jamais en début de phrase, jamais en série.`,
};

const CLOSING = {
  reflectiveQuestion: () => "Termine par UNE question ouverte, concrète, qui prolonge le propos. Pas de « Et vous ? ».",
  conclusiveStatement: () => "Termine par une affirmation nette. Le post ne contient AUCUNE question.",
  resourcePointer: (p) => `Termine par un renvoi vers : ${p.closing.resourceLabel}. N'écris aucune adresse ni aucun lien que tu n'as pas reçu.`,
};

function hashtags(p) {
  const h = p.hashtags;
  if (h.mode === "none" || h.max === 0 || h.position === "none") return "Aucun hashtag.";
  if (h.mode === "closedList") return `Choisis 0 à ${h.max} hashtags UNIQUEMENT dans cette liste, avec cette casse exacte : ${h.list.join(" ")}. N'en crée aucun autre. Place-les sur une dernière ligne.`;
  return `0 à ${h.max} hashtags, précis, jamais génériques (#motivation, #success). Place-les sur une dernière ligne.`;
}

const INTERDITS = [
  "Aucune structure « Ce n'est pas X, c'est Y » ni « Pas pour X, mais pour Y ».",
  "Aucune ouverture du type « Dans un monde où… », « Imaginez… », « Et si… ? », « Saviez-vous que… ».",
  "Aucun triplet systématique (« rapide, simple, efficace »), aucun superlatif creux (« révolutionnaire », « game-changer »).",
  "Aucune morale conclusive, aucune leçon générale, aucun « En conclusion ».",
  "Supprime toute phrase dont le sujet pourrait être remplacé par n'importe quelle autre entreprise.",
];

// Renvoie le bloc de règles (texte). Lève une Error si le profil est invalide ou le bloc trop long.
export function compileWritingProfile(raw) {
  const v = validateWritingProfile(raw);
  if (!v.ok) throw new Error(`profil de rédaction invalide : ${v.errors.join(" ; ")}`);
  const p = v.profile;
  const sections = [];
  const add = (title, ...lines) => sections.push(`## ${sections.length + 1}. ${title}\n${lines.filter(Boolean).join("\n")}`);

  add(`Température stylistique (${p.tone.warmth}/4)`, TONE_BLOCKS[p.tone.warmth]);
  add("Posture d'énonciation", PERSONA[p.persona.voice](p));
  add("Emojis", EMOJI[p.emoji.policy](p));
  add("Typographie", p.typography.allowEmDash ? "Le tiret cadratin (—) est autorisé pour les incises." : "N'utilise JAMAIS le tiret cadratin (—) ni le demi-cadratin (–).",
    p.typography.frenchStrict && p.language === "fr" ? "Guillemets français « ainsi », avec espace insécable à l'intérieur. Espace insécable avant : ; ! ? et avant ». Points de suspension en un seul caractère (…)." : "");
  if (p.orthography.length) add("Graphies imposées", ...p.orthography.map((r) => `- Écris « ${r.write} ». N'écris jamais : ${r.neverWrite.map((x) => `« ${x} »`).join(", ")}.`));
  add("Hashtags", hashtags(p));
  add("Chute", CLOSING[p.closing.style](p));
  if (p.sourcing.strict) add("Sourcing strict (priorité absolue)",
    "- Tout fait, chiffre, date, nom, citation et exemple doit figurer dans les connaissances fournies.",
    "- Interdit : statistiques, études, entreprises, personnes ou anecdotes absentes des connaissances fournies, même connues du grand public.",
    "- Si le matériau ne suffit pas pour un point, ne l'écris pas. Écris moins.");
  add("Interdits permanents", ...INTERDITS.map((x) => `- ${x}`), p.bannedPhrases.length ? `- Expressions interdites : ${p.bannedPhrases.map((x) => `« ${x} »`).join(", ")}.` : "");
  if (p.length?.defaultMaxChars) add("Longueur", `${p.length.defaultMaxChars} caractères au maximum.`);

  const block = [BLOCK_START, "Ces règles priment sur tout autre style.", ...sections, BLOCK_END].join("\n");
  if (block.length > MAX_COMPILED_CHARS) throw new Error(`règles trop longues (${block.length} caractères, ${MAX_COMPILED_CHARS} au maximum)`);
  return block;
}

// Valeur à écrire dans User.styleNotes : les consignes libres de la personne, puis le bloc généré. Régénérable sans perdre les consignes libres.
export function compileStyleNotes(raw) {
  const v = validateWritingProfile(raw);
  if (!v.ok) throw new Error(`profil de rédaction invalide : ${v.errors.join(" ; ")}`);
  const block = compileWritingProfile(raw);
  return v.profile.freeNotes ? `${v.profile.freeNotes}\n\n${block}` : block;
}

// Retrouve les consignes libres dans un styleNotes existant (tout ce qui précède le bloc généré).
export function extractFreeNotes(styleNotes) {
  const s = String(styleNotes ?? "");
  const i = s.indexOf(BLOCK_START);
  return (i === -1 ? s : s.slice(0, i)).trim();
}
