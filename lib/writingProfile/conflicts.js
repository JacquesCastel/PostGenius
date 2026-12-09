// Détection des conflits entre une consigne en texte libre (remarque apprise, ligne du style déduit) et les réglages structurés. PUR, déterministe, sans IA.
// classifyRemark(texte, profil) → { decision, path?, setting?, reason?, patch? }
//   conflict  : la consigne contredit un réglage → à suspendre (le réglage structuré l'emporte), badge « Remplacée par … »
//   redundant : le réglage structuré la couvre déjà (ou le code la garantit) → à suspendre, badge « Déjà garanti … »
//   migrate   : elle exprime un réglage qui n'existe pas encore dans le profil → proposition de la déplacer (patch à fusionner dans le profil)
//   neutral   : aucun lien avec un réglage → inchangée
// Le texte est comparé sans accents ni casse ; une règle ne se déclenche que sur une formulation nette (en cas de doute : neutral).
import { validateWritingProfile } from "./schema.js";

const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’‘`]/g, "'").replace(/\s+/g, " ").trim();
const NEG = /\b(pas|plus|jamais|aucun|aucune|sans|evite|eviter|bannis|bannir|supprime|supprimer|retire|retirer|interdit|interdis|arrete|arreter|stop|ne)\b/;
const negated = (n, re) => { const m = n.match(re); if (!m) return false; return NEG.test(n.slice(Math.max(0, m.index - 40), m.index + m[0].length)); };

export const SETTING_LABELS = {
  "tone": "Niveau 1 · Température", "persona.voice": "Niveau 1 · Qui parle ?", "persona.address": "Niveau 1 · Tutoiement",
  "emoji": "Niveau 1 · Emojis", "length": "Longueur", "typography": "Niveau 2 · Typographie", "closing": "Niveau 2 · Chute",
  "sourcing": "Niveau 2 · Sourcing strict", "hashtags": "Niveau 3 · Hashtags", "orthography": "Niveau 3 · Graphies",
};
const conflict = (path, extra = {}) => ({ decision: "conflict", path, setting: SETTING_LABELS[path], reason: `Remplacée par votre réglage ${SETTING_LABELS[path]}`, ...extra });
const redundant = (path, why) => ({ decision: "redundant", path, setting: SETTING_LABELS[path], reason: why ?? `Déjà garanti par votre réglage ${SETTING_LABELS[path]}` });
const migrate = (path, patch, note) => ({ decision: "migrate", path, setting: SETTING_LABELS[path], reason: `Peut devenir un réglage ${SETTING_LABELS[path]}`, patch, ...(note ? { note } : {}) });
const NEUTRAL = { decision: "neutral" };

const EMOJI = /\b(emojis?|emoticones?|smileys?)\b/;
const EMOJI_WISH = /\b(ajoute|ajouter|mets|mettre|utilise|utiliser|insere|inserer|glisse|glisser|integre|integrer|termine avec|avec des|quelques|plus d'|des)\b/;

const RULES = [
  // Emojis
  (n, p) => {
    if (!EMOJI.test(n)) return null;
    const policy = p.emoji.policy;
    if (negated(n, EMOJI)) return policy === "moderate" ? conflict("emoji") : redundant("emoji");
    if (EMOJI_WISH.test(n)) return policy === "moderate" ? redundant("emoji", "Déjà couvert par votre réglage Niveau 1 · Emojis") : conflict("emoji");
    return null;
  },
  // Tiret cadratin : toujours supprimé (règle de la maison, garantie par le code)
  (n) => {
    if (!/(tirets? (cadratin|long|demi-cadratin)|—|–)/.test(n)) return null;
    return /\b(utilise|utiliser|ajoute|ajouter|mets|mettre|garde|garder)\b/.test(n) && !NEG.test(n) ? conflict("typography") : redundant("typography", "Déjà garanti : le tiret cadratin est toujours supprimé");
  },
  // Hashtags
  (n, p, raw) => {
    let tags = [...String(raw).matchAll(/#[\p{L}\p{N}_]+/gu)].map((m) => m[0]);
    let spaced = false;
    if (!tags.length) { // « ajoute le # communication btob » : dièse suivi d'un espace
      const m = String(raw).match(/#\s+([\p{L}\p{N}_]+(?:\s[\p{L}\p{N}_]+)?)/u);
      if (m) { tags = ["#" + m[1].split(/\s/).map((w, i) => (i ? w[0].toUpperCase() + w.slice(1) : w)).join("")]; spaced = true; }
    }
    const h = p.hashtags;
    if (/\bhashtags?\b/.test(n) && negated(n, /\bhashtags?\b/) && !tags.length) return h.mode === "none" || h.max === 0 ? redundant("hashtags") : conflict("hashtags");
    if (!tags.length) return null;
    if (h.mode === "none" || h.max === 0) return conflict("hashtags");
    if (h.mode === "closedList") {
      const missing = tags.filter((t) => !h.list.includes(t));
      return missing.length ? migrate("hashtags", { hashtags: { list: [...h.list, ...missing] } }, spaced ? `Vérifiez l'écriture du hashtag : ${missing[0]}` : undefined) : redundant("hashtags", "Déjà dans votre liste de hashtags (Niveau 3 · Charte)");
    }
    return migrate("hashtags", { hashtags: { mode: "closedList", list: [...new Set(tags)] } }, `Passer en liste fermée : les autres hashtags ne seront plus utilisés.${spaced ? ` Vérifiez l'écriture : ${tags[0]}.` : ""}`);
  },
  // Qui parle ? On lit proposition par proposition : « Écris au nous (…), jamais au je » demande « nous » ; la partie négative
  // ne doit pas rendre toute la phrase neutre. Une proposition négative seule (« n'écris jamais je ») reste neutre (prudence).
  (n, p) => {
    const voiceOf = (c) => {
      if (/troisieme personne/.test(c)) return "tierce";
      if (/(?:premiere|1re|1ere) personne du pluriel|(?:ecris|redige|parle|utilise|emploie|exprime[- ]toi)[^.]{0,30}\bnous\b|\bnous\b[^.]{0,20}(?:uniquement|exclusivement|toujours)|au nom de (?:l'entreprise|la marque|l'equipe)/.test(c)) return "nous";
      if (/(?:premiere|1re|1ere) personne(?! du pluriel)|(?:ecris|redige|parle|utilise|emploie)[^.]{0,30}\bje\b|\bje\b[^.]{0,20}(?:uniquement|exclusivement|toujours)/.test(c)) return "je";
      return null;
    };
    let want = null;
    for (const clause of n.split(/[,;:]| mais /)) { if (NEG.test(clause)) continue; want = voiceOf(clause); if (want) break; }
    if (!want) return null;
    return want === p.persona.voice ? redundant("persona.voice") : conflict("persona.voice");
  },
  // Tutoiement / vouvoiement
  (n, p) => {
    const tu = /\b(tutoie|tutoiement|tutoyer|tutoyons)\b/.test(n), vous = /\b(vouvoie|vouvoiement|vouvoyer)\b/.test(n);
    if (tu === vous) return null;
    const want = NEG.test(n) ? (tu ? "vous" : "tu") : tu ? "tu" : "vous";
    const cur = p.persona.address;
    if (!cur) return migrate("persona.address", { persona: { address: want } });
    return cur === want ? redundant("persona.address") : conflict("persona.address");
  },
  // Chute
  (n, p) => {
    const q = /(termine|finis|finir|conclus|conclure|clos|cloture)[^.]{0,20}par une question|question (ouverte )?en fin de post|chute en question/.test(n);
    const a = /(termine|finis|finir|conclus|conclure)[^.]{0,20}par une (affirmation|phrase nette|conclusion)|pas de question (a la fin|en fin|finale)|ne termine pas par une question/.test(n);
    if (q === a) return null;
    const want = q ? "reflectiveQuestion" : "conclusiveStatement";
    return p.closing.style === want ? redundant("closing") : conflict("closing");
  },
  // Longueur
  (n, p) => {
    const m = n.match(/(?:maximum|max\.?|au plus|moins de|pas plus de|limite[^.]{0,10}a|jusqu'a)\s*(\d[\d ]{2,4})\s*caracteres|(\d[\d ]{2,4})\s*caracteres\s*(?:maximum|max|au plus)/);
    if (!m) return null;
    const v = Number((m[1] ?? m[2]).replace(/ /g, ""));
    if (!Number.isInteger(v) || v < 300 || v > 3000) return null;
    const cur = p.length?.defaultMaxChars;
    if (cur == null) return migrate("length", { length: { defaultMaxChars: v } });
    return cur === v ? redundant("length") : conflict("length");
  },
  // Graphies : « écris X, jamais Y »
  (n, p, raw) => {
    const m = String(raw).match(/(?:ecris|écris|ecrire|écrire)\s+[«"']?([^«»"',.;]{1,60}?)[»"']?\s*[,;]?\s*(?:et\s+)?(?:jamais|pas|non)\s+[«"']?([^«»"',.;]{1,60}?)[»"']?\s*\.?\s*$/i);
    if (!m) return null;
    const write = m[1].trim(), never = m[2].trim();
    if (!write || !never || write === never) return null;
    if (p.orthography.some((r) => r.write === write && r.neverWrite.includes(never))) return redundant("orthography", "Déjà dans vos graphies imposées (Niveau 3 · Charte)");
    if (p.orthography.some((r) => r.neverWrite.includes(write))) return conflict("orthography");
    return migrate("orthography", { orthography: [...p.orthography, { write, neverWrite: [never] }] });
  },
  // Sourcing
  (n, p) => {
    if (!/n'invente (rien|aucun|jamais)|aucun (chiffre|fait|exemple) (invente|non source)|pas de (chiffre|statistique|donnee)s? (inventee?s?|non sourcee?s?)|(cite|utilise) (uniquement|seulement) (les|mes) (sources|connaissances)/.test(n)) return null;
    return p.sourcing.strict ? redundant("sourcing") : migrate("sourcing", { sourcing: { strict: true } });
  },
  // Température
  (n, p) => {
    const formal = /\bton (plus )?(formel|institutionnel|soutenu|sobre)\b|style (plus )?(formel|institutionnel)\b/.test(n);
    const warm = /\b(ton|style) (plus )?(familier|decontracte|conversationnel|incarne|oral)\b/.test(n);
    if (formal === warm) return null;
    if (formal) return p.tone.warmth >= 3 ? conflict("tone") : null;
    return p.tone.warmth <= 1 ? conflict("tone") : null;
  },
];

// Fusion profonde (objets seulement) : applique le patch d'une migration au profil.
export function applyPatch(profile, patch) {
  const out = JSON.parse(JSON.stringify(profile));
  const merge = (t, s) => { for (const [k, v] of Object.entries(s)) { if (v && typeof v === "object" && !Array.isArray(v) && t[k] && typeof t[k] === "object" && !Array.isArray(t[k])) merge(t[k], v); else t[k] = JSON.parse(JSON.stringify(v)); } };
  merge(out, patch);
  return out;
}

const ORDER = { conflict: 3, redundant: 2, migrate: 1, neutral: 0 };

// profil : brut ou validé. Sans profil valide, rien n'est un conflit (aucun réglage structuré n'est en vigueur).
export function classifyRemark(text, rawProfile) {
  const v = rawProfile ? validateWritingProfile(rawProfile) : null;
  if (!v?.ok) return NEUTRAL;
  const raw = String(text ?? ""), n = norm(raw);
  if (!n) return NEUTRAL;
  let best = NEUTRAL;
  for (const rule of RULES) {
    const r = rule(n, v.profile, raw);
    if (r && ORDER[r.decision] > ORDER[best.decision]) best = r;
  }
  return best;
}

// Liste de remarques [{ id, text }] → même liste avec la décision de chacune.
export const evaluateRemarks = (remarks, profile) => (remarks ?? []).map((r) => ({ ...r, ...classifyRemark(r.text, profile) }));

// Remarques suspendues dont le conflit a disparu (réglage modifié depuis) : à restaurer.
export const restorable = (suspended, profile) => (suspended ?? []).filter((r) => { const d = classifyRemark(r.text, profile).decision; return d === "neutral" || d === "migrate"; });

// Style déduit (notes libres) : une ligne par consigne ; les lignes en conflit ou redondantes sont omises du bloc compilé (jamais effacées du stockage).
export function filterFreeNotes(text, profile) {
  const kept = [], dropped = [];
  for (const line of String(text ?? "").split("\n")) {
    const r = line.trim() ? classifyRemark(line, profile) : NEUTRAL;
    if (r.decision === "conflict" || r.decision === "redundant") dropped.push({ line, ...r }); else kept.push(line);
  }
  return { text: kept.join("\n").replace(/\n{3,}/g, "\n\n").trim(), dropped };
}
