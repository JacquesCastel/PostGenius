// Profil de rédaction : réglages éditoriaux structurés (température, posture, emojis, typographie, graphies, hashtags, chute, sourcing)
// et leur validation. PUR : aucune lecture de base, aucun accès réseau. Les imports portent leur extension (testables sous Node).
export const LANGUAGES = ["fr", "en", "es", "de", "it", "pt", "nl", "ar", "pl"];
export const VOICES = ["je", "nous", "tierce"];
export const ADDRESSES = ["tu", "vous"];
export const EMOJI_POLICIES = ["none", "symbols", "moderate"];
export const HASHTAG_MODES = ["free", "closedList", "none"];
export const CLOSING_STYLES = ["reflectiveQuestion", "conclusiveStatement", "resourcePointer"];
export const LOCK_STATES = ["locked", "suggested", "free"];
export const SCHEMA_VERSION = 1;

export const LIMITS = { orthography: 50, neverWrite: 10, term: 60, hashtagList: 30, hashtagMax: 10, emojiMax: 6, bannedPhrases: 50, phrase: 80, freeNotes: 3000, vocabulary: 30, entityName: 80, authorRole: 80, resourceLabel: 120, maxChars: [300, 3000] };

export const DEFAULTS = Object.freeze({
  schemaVersion: SCHEMA_VERSION,
  language: "fr",
  tone: { warmth: 2 },
  persona: { voice: "je" },
  emoji: { policy: "none", symbolsAllowed: ["→", "•"], maxPerPost: 2 },
  typography: { frenchStrict: false, allowEmDash: false },
  orthography: [],
  hashtags: { mode: "free", list: [], max: 3, position: "end" },
  closing: { style: "reflectiveQuestion" },
  sourcing: { strict: false },
  bannedPhrases: [],
  freeNotes: "",
  vocabulary: [],
});

const KEYS = {
  root: ["schemaVersion", "language", "tone", "persona", "emoji", "typography", "orthography", "hashtags", "closing", "sourcing", "length", "bannedPhrases", "freeNotes", "vocabulary", "inheritance"],
  tone: ["warmth"], persona: ["voice", "address", "entityName", "authorRole"], emoji: ["policy", "symbolsAllowed", "maxPerPost"],
  typography: ["frenchStrict", "allowEmDash"], hashtags: ["mode", "list", "max", "position"], closing: ["style", "resourceLabel"],
  sourcing: ["strict"], length: ["defaultMaxChars"], inheritance: ["templateId", "templateVersion", "locks", "overrides"],
};
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v));

// Valide et normalise : renvoie { ok, profile, errors }. Les champs absents prennent leur valeur par défaut ; tout champ inconnu ou hors limite est une erreur
// (jamais corrigé en silence : une consigne mal comprise ne doit pas devenir une règle différente).
export function validateWritingProfile(raw) {
  const errors = [];
  const err = (path, msg) => errors.push(`${path} : ${msg}`);
  if (!isObj(raw)) return { ok: false, profile: null, errors: ["le profil doit être un objet"] };
  const p = clone(DEFAULTS);

  const unknown = (obj, allowed, path) => { for (const k of Object.keys(obj)) if (!allowed.includes(k)) err(path ? `${path}.${k}` : k, "champ inconnu"); };
  const section = (name) => { if (raw[name] === undefined) return null; if (!isObj(raw[name])) { err(name, "objet attendu"); return null; } unknown(raw[name], KEYS[name], name); return raw[name]; };
  const text = (v, path, max) => { if (typeof v !== "string") { err(path, "texte attendu"); return ""; } const t = v.trim(); if (t.length > max) err(path, `${max} caractères au maximum`); return t; };
  const int = (v, path, min, max) => { if (!Number.isInteger(v) || v < min || v > max) { err(path, `entier entre ${min} et ${max} attendu`); return null; } return v; };
  const bool = (v, path) => { if (typeof v !== "boolean") { err(path, "booléen attendu"); return false; } return v; };
  const oneOf = (v, list, path) => { if (!list.includes(v)) { err(path, `valeur parmi ${list.join(", ")}`); return null; } return v; };

  unknown(raw, KEYS.root, "");
  if (raw.schemaVersion !== undefined && raw.schemaVersion !== SCHEMA_VERSION) err("schemaVersion", `version ${SCHEMA_VERSION} attendue`);
  if (raw.language !== undefined) p.language = oneOf(raw.language, LANGUAGES, "language") ?? p.language;

  let s = section("tone");
  if (s && s.warmth !== undefined) p.tone.warmth = int(s.warmth, "tone.warmth", 0, 4) ?? p.tone.warmth;

  s = section("persona");
  if (s) {
    if (s.voice !== undefined) p.persona.voice = oneOf(s.voice, VOICES, "persona.voice") ?? p.persona.voice;
    if (s.address !== undefined) p.persona.address = oneOf(s.address, ADDRESSES, "persona.address") ?? undefined;
    if (s.entityName !== undefined) p.persona.entityName = text(s.entityName, "persona.entityName", LIMITS.entityName);
    if (s.authorRole !== undefined) p.persona.authorRole = text(s.authorRole, "persona.authorRole", LIMITS.authorRole);
  }
  if (p.persona.voice === "tierce" && !p.persona.entityName) err("persona.entityName", "obligatoire pour la posture à la troisième personne");
  if (p.persona.voice === "nous" && raw.persona?.entityName !== undefined && !p.persona.entityName) delete p.persona.entityName;
  if (!p.persona.entityName) delete p.persona.entityName;
  if (!p.persona.address) delete p.persona.address;
  if (!p.persona.authorRole) delete p.persona.authorRole;

  s = section("emoji");
  if (s) {
    if (s.policy !== undefined) p.emoji.policy = oneOf(s.policy, EMOJI_POLICIES, "emoji.policy") ?? p.emoji.policy;
    if (s.maxPerPost !== undefined) p.emoji.maxPerPost = int(s.maxPerPost, "emoji.maxPerPost", 0, LIMITS.emojiMax) ?? p.emoji.maxPerPost;
    if (s.symbolsAllowed !== undefined) {
      if (!Array.isArray(s.symbolsAllowed) || s.symbolsAllowed.length > 10 || s.symbolsAllowed.some((x) => typeof x !== "string" || !x || [...x].length > 2)) err("emoji.symbolsAllowed", "liste de 10 symboles au plus, de 2 caractères au plus");
      else p.emoji.symbolsAllowed = [...new Set(s.symbolsAllowed)];
    }
  }

  s = section("typography");
  if (s) {
    if (s.frenchStrict !== undefined) p.typography.frenchStrict = bool(s.frenchStrict, "typography.frenchStrict");
    if (s.allowEmDash !== undefined) p.typography.allowEmDash = bool(s.allowEmDash, "typography.allowEmDash");
  }

  if (raw.orthography !== undefined) {
    if (!Array.isArray(raw.orthography) || raw.orthography.length > LIMITS.orthography) err("orthography", `liste de ${LIMITS.orthography} règles au plus`);
    else {
      p.orthography = [];
      raw.orthography.forEach((r, i) => {
        const path = `orthography[${i}]`;
        if (!isObj(r)) return err(path, "objet attendu");
        unknown(r, ["write", "neverWrite", "caseSensitive"], path);
        const write = text(r.write ?? "", `${path}.write`, LIMITS.term);
        if (!write) err(`${path}.write`, "obligatoire");
        if (!Array.isArray(r.neverWrite) || r.neverWrite.length < 1 || r.neverWrite.length > LIMITS.neverWrite) return err(`${path}.neverWrite`, `de 1 à ${LIMITS.neverWrite} graphies interdites`);
        const never = [...new Set(r.neverWrite.map((x, j) => text(x, `${path}.neverWrite[${j}]`, LIMITS.term)).filter((x) => x && x !== write))];
        if (!never.length) err(`${path}.neverWrite`, "au moins une graphie différente de la graphie imposée");
        p.orthography.push({ write, neverWrite: never, caseSensitive: r.caseSensitive === undefined ? true : bool(r.caseSensitive, `${path}.caseSensitive`) });
      });
    }
  }

  s = section("hashtags");
  if (s) {
    if (s.mode !== undefined) p.hashtags.mode = oneOf(s.mode, HASHTAG_MODES, "hashtags.mode") ?? p.hashtags.mode;
    if (s.max !== undefined) p.hashtags.max = int(s.max, "hashtags.max", 0, LIMITS.hashtagMax) ?? p.hashtags.max;
    if (s.position !== undefined) p.hashtags.position = oneOf(s.position, ["end", "none"], "hashtags.position") ?? p.hashtags.position;
    if (s.list !== undefined) {
      if (!Array.isArray(s.list) || s.list.length > LIMITS.hashtagList || s.list.some((h) => typeof h !== "string" || !/^#[\p{L}\p{N}_]+$/u.test(h))) err("hashtags.list", `liste de ${LIMITS.hashtagList} hashtags au plus, chacun de la forme #Mot (sans espace)`);
      else {
        const seen = new Map();
        for (const h of s.list) { const k = h.toLowerCase(); if (seen.has(k) && seen.get(k) !== h) err("hashtags.list", `deux casses pour ${h} : une seule est permise`); seen.set(k, h); }
        p.hashtags.list = [...seen.values()];
      }
    }
  }
  if (p.hashtags.mode === "closedList" && p.hashtags.list.length === 0) err("hashtags.list", "obligatoire en mode liste fermée");

  s = section("closing");
  if (s) {
    if (s.style !== undefined) p.closing.style = oneOf(s.style, CLOSING_STYLES, "closing.style") ?? p.closing.style;
    if (s.resourceLabel !== undefined) p.closing.resourceLabel = text(s.resourceLabel, "closing.resourceLabel", LIMITS.resourceLabel);
  }
  if (p.closing.style === "resourcePointer" && !p.closing.resourceLabel) err("closing.resourceLabel", "obligatoire pour un renvoi vers une ressource");
  if (!p.closing.resourceLabel) delete p.closing.resourceLabel;

  s = section("sourcing");
  if (s && s.strict !== undefined) p.sourcing.strict = bool(s.strict, "sourcing.strict");

  s = section("length");
  if (s && s.defaultMaxChars !== undefined) p.length = { defaultMaxChars: int(s.defaultMaxChars, "length.defaultMaxChars", ...LIMITS.maxChars) ?? undefined };

  if (raw.bannedPhrases !== undefined) {
    if (!Array.isArray(raw.bannedPhrases) || raw.bannedPhrases.length > LIMITS.bannedPhrases) err("bannedPhrases", `liste de ${LIMITS.bannedPhrases} expressions au plus`);
    else p.bannedPhrases = [...new Set(raw.bannedPhrases.map((x, i) => text(x, `bannedPhrases[${i}]`, LIMITS.phrase)).filter(Boolean))];
  }
  if (raw.freeNotes !== undefined) p.freeNotes = text(raw.freeNotes, "freeNotes", LIMITS.freeNotes);
  // Vocabulaire repéré dans les anciens posts : [{ term, posts?, of?, manual? }] (posts = nombre de posts où le terme revient, sur « of »)
  if (raw.vocabulary !== undefined) {
    if (!Array.isArray(raw.vocabulary) || raw.vocabulary.length > LIMITS.vocabulary) err("vocabulary", `liste de ${LIMITS.vocabulary} termes au plus`);
    else {
      const seen = new Set();
      raw.vocabulary.forEach((x, i) => {
        const e = typeof x === "string" ? { term: x, manual: true } : x;
        if (!isObj(e)) { err(`vocabulary[${i}]`, "terme attendu"); return; }
        const term = text(e.term, `vocabulary[${i}].term`, LIMITS.term).replace(/\s+/g, " ");
        if (!term || seen.has(term.toLowerCase())) return;
        seen.add(term.toLowerCase());
        const item = { term };
        if (e.posts !== undefined && e.of !== undefined) { const a = int(e.posts, `vocabulary[${i}].posts`, 0, 1_000_000), b = int(e.of, `vocabulary[${i}].of`, 0, 1_000_000); if (a !== null && b !== null) { item.posts = a; item.of = b; } }
        if (e.manual === true) item.manual = true;
        p.vocabulary.push(item);
      });
    }
  }

  s = section("inheritance");
  if (s) {
    const inh = { templateId: null, templateVersion: null, locks: {}, overrides: [] };
    if (s.templateId !== undefined && s.templateId !== null) inh.templateId = text(s.templateId, "inheritance.templateId", 80);
    if (s.templateVersion !== undefined && s.templateVersion !== null) inh.templateVersion = int(s.templateVersion, "inheritance.templateVersion", 0, 1_000_000);
    if (s.locks !== undefined) {
      if (!isObj(s.locks)) err("inheritance.locks", "objet attendu");
      else for (const [path, state] of Object.entries(s.locks)) { if (!isValidPath(path)) err(`inheritance.locks.${path}`, "chemin de champ inconnu"); else if (!LOCK_STATES.includes(state)) err(`inheritance.locks.${path}`, `état parmi ${LOCK_STATES.join(", ")}`); else inh.locks[path] = state; }
    }
    if (s.overrides !== undefined) {
      if (!Array.isArray(s.overrides) || s.overrides.some((x) => typeof x !== "string" || !isValidPath(x))) err("inheritance.overrides", "liste de chemins de champs");
      else inh.overrides = [...new Set(s.overrides)];
    }
    p.inheritance = inh;
  }
  return errors.length ? { ok: false, profile: null, errors } : { ok: true, profile: p, errors: [] };
}

// Chemins de champs adressables par les verrous : une section entière (« hashtags ») ou un champ (« hashtags.max »).
export function isValidPath(path) {
  if (typeof path !== "string") return false;
  const [head, tail, ...rest] = path.split(".");
  if (rest.length || !KEYS.root.includes(head) || head === "inheritance" || head === "schemaVersion") return false;
  if (tail === undefined) return true;
  return Array.isArray(KEYS[head]) && KEYS[head].includes(tail);
}
