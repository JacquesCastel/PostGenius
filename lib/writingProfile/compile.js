// Compilateur : traduit un profil de rédaction validé en consignes fixes et non ambiguës pour le modèle de rédaction. PUR et déterministe.
// Chaque valeur du profil correspond à un texte écrit une fois pour toutes (jamais « ton 0,7 » : une consigne mesurable).
import { validateWritingProfile } from "./schema.js";
import { filterFreeNotes } from "./conflicts.js";

export const BLOCK_START = "<<<RÈGLES ÉDITORIALES VERCÉA (générées, ne pas modifier à la main)";
export const BLOCK_END = "FIN DES RÈGLES ÉDITORIALES VERCÉA>>>";
export const FREE_START = "<<<STYLE DÉDUIT DES POSTS DE L'AUTEUR (priorité 3 : à suivre sauf contradiction avec les règles ci-dessus)";
export const FREE_END = "FIN DU STYLE DÉDUIT>>>";
export const VOCAB_START = "<<<VOCABULAIRE DE L'AUTEUR (priorité 3 : repéré dans ses anciens posts)";
export const VOCAB_END = "FIN DU VOCABULAIRE>>>";
export const MAX_COMPILED_CHARS = 4500;

export const TONE_BLOCKS = [
  "Registre institutionnel et analytique. Phrases de 15 à 25 mots. Aucune anecdote personnelle, aucune interpellation du lecteur. Le fait d'abord, l'analyse ensuite.",
  "Registre professionnel posé. Aucune familiarité. Une seule observation concrète tirée du matériau.",
  "Registre équilibré. Alterne phrases courtes et phrases longues. Une anecdote ou un cas concret tiré du matériau.",
  "Registre direct. Phrases courtes. Une scène ou un détail vécu tiré du matériau. Une adresse au lecteur au plus.",
  "Registre incarné et conversationnel. Phrases courtes, ancrées dans le vécu de l'auteur. Hésitations et nuances permises. Aucun jargon que l'auteur n'emploierait pas à l'oral.",
];

// « nous » et la 3e personne sont des choix explicites (« je » est la valeur par défaut). Le moteur ajoute plus bas un bloc
// « OÙ CE POST SERA PUBLIÉ » qui impose « je » au profil personnel : on lui retire la personne grammaticale, pas le contexte.
const PERSONA_PRIORITY = " Cette posture prime sur toute consigne « OÙ CE POST SERA PUBLIÉ » donnée plus loin : de cette consigne, ne retiens que le contexte (profil personnel ou page), jamais la personne grammaticale.";

// Le bloc est compilé une fois pour la personne ; le moteur ajoute ensuite, pour chaque post, l'entreprise choisie (« Entreprise / marque ») et le lieu de
// publication (« OÙ CE POST SERA PUBLIÉ »). Chaque posture dit donc comment elle s'articule avec ces deux informations, pour qu'aucune consigne ne contredise l'autre.
const OTHER_COMPANY = " Si ce post est écrit pour une autre entreprise que celle-ci (voir « Entreprise / marque » plus loin), écris au nom de cette entreprise.";
const PERSONA = {
  je: () => "Écris à la première personne du singulier. N'écris jamais « nous » pour désigner l'auteur. Seule exception : pour un post publié sur une page entreprise (voir « OÙ CE POST SERA PUBLIÉ » plus loin), la voix de la marque prime et se dit « nous ».",
  nous: (p) => `Écris à la première personne du pluriel, au nom de ${p.persona.entityName ?? "l'organisation"}. N'écris jamais « je ».${PERSONA_PRIORITY}${p.persona.entityName ? OTHER_COMPANY : ""}`,
  tierce: (p) => `Écris à la troisième personne, en nommant ${p.persona.entityName}. N'écris ni « je » ni « nous ».${PERSONA_PRIORITY}${OTHER_COMPANY.replace("écris au nom de cette entreprise", "nomme cette entreprise")}`,
};

const ADDRESS = {
  tu: "Tutoie le lecteur (« tu », « ton »). N'écris jamais « vous » pour t'adresser à lui.",
  vous: "Vouvoie le lecteur (« vous », « votre »). N'écris jamais « tu » pour t'adresser à lui.",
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

// Ordre de priorité énoncé au modèle. Le moteur place ce bloc AVANT les exemples de posts et les remarques de l'auteur :
// le texte dit explicitement que ces éléments ne peuvent pas contredire les règles ci-dessous.
const HIERARCHY = [
  "ORDRE DE PRIORITÉ STRICT en cas de contradiction, y compris avec les remarques de l'auteur et les exemples de posts qui suivent :",
  " P1 · Les règles ci-dessous : absolues. Aucune remarque, aucun exemple, aucun style déduit ne peut les contredire.",
  " P2 · Les remarques de l'auteur : à appliquer sauf si elles contredisent P1.",
  " P3 · Le style déduit de ses anciens posts : sert à imiter le ton et le rythme, jamais à décider d'une règle de forme (emojis, personne, tutoiement, hashtags, chute, typographie).",
  "RÈGLES P1 :",
];

// Texte des règles sans l'en-tête de hiérarchie (qui cite « tutoiement », « emojis »… pour dire ce que le style déduit ne décide pas).
// Pour les lecteurs qui cherchent des consignes dans le texte (contrôle avant publication) : l'en-tête n'est pas une consigne.
export const withoutHierarchy = (styleNotes) => HIERARCHY.reduce((t, line) => t.replace(`${line}\n`, ""), String(styleNotes ?? ""));

// Renvoie le bloc de règles (texte). Lève une Error si le profil est invalide ou le bloc trop long.
export function compileWritingProfile(raw) {
  const v = validateWritingProfile(raw);
  if (!v.ok) throw new Error(`profil de rédaction invalide : ${v.errors.join(" ; ")}`);
  const p = v.profile;
  const sections = [];
  const add = (title, ...lines) => sections.push(`## ${sections.length + 1}. ${title}\n${lines.filter(Boolean).join("\n")}`);

  add(`Température stylistique (${p.tone.warmth}/4)`, TONE_BLOCKS[p.tone.warmth]);
  add("Posture d'énonciation", PERSONA[p.persona.voice](p), p.persona.address ? ADDRESS[p.persona.address] : "");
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

  const block = [BLOCK_START, ...HIERARCHY, ...sections, BLOCK_END].join("\n");
  if (block.length > MAX_COMPILED_CHARS) throw new Error(`règles trop longues (${block.length} caractères, ${MAX_COMPILED_CHARS} au maximum)`);
  return block;
}

// Valeur à écrire dans User.styleNotes : le bloc de règles (P1), puis le style déduit (P3, notes libres de la personne) s'il y en a.
// Les lignes du style déduit qui contredisent un réglage (ou que le code garantit déjà) sont omises ici, jamais effacées de profile.freeNotes.
export function compileStyleNotes(raw) {
  const v = validateWritingProfile(raw);
  if (!v.ok) throw new Error(`profil de rédaction invalide : ${v.errors.join(" ; ")}`);
  const block = compileWritingProfile(raw);
  const free = filterFreeNotes(v.profile.freeNotes, v.profile).text;
  const vocab = vocabularyBlock(v.profile);
  return [block, free && `${FREE_START}\n${free}\n${FREE_END}`, vocab].filter(Boolean).join("\n\n");
}

// Vocabulaire repéré dans les anciens posts (priorité 3). Un terme interdit ou à graphie imposée par ailleurs n'y figure jamais.
export function vocabularyBlock(profile) {
  const banned = new Set([...(profile.bannedPhrases ?? []), ...(profile.orthography ?? []).flatMap((r) => r.neverWrite)].map((x) => x.toLowerCase()));
  const terms = (profile.vocabulary ?? []).map((x) => x.term).filter((t) => !banned.has(t.toLowerCase()));
  if (!terms.length) return "";
  return `${VOCAB_START}\nMots et expressions qui reviennent dans ses posts : ${terms.map((t) => `« ${t} »`).join(", ")}.\nÀ employer naturellement quand le sujet s'y prête. Jamais en bourrage, jamais forcés, jamais tous dans le même post.\n${VOCAB_END}`;
}

// Retrouve les notes libres dans un styleNotes existant : section « style déduit » (format actuel), sinon tout ce qui précède le bloc généré (ancien format).
export function extractFreeNotes(styleNotes) {
  const s = String(styleNotes ?? "");
  const f = s.indexOf(FREE_START);
  if (f !== -1) { const e = s.indexOf(FREE_END, f); return s.slice(f + FREE_START.length, e === -1 ? undefined : e).trim(); }
  const i = s.indexOf(BLOCK_START);
  return (i === -1 ? s : s.slice(0, i)).trim();
}
