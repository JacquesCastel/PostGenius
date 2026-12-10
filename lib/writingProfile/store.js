// Stockage du profil de rédaction : User.writingProfile (JSON, source de vérité) + User.styleNotes
// (notes libres + bloc compilé, seul champ lu par le moteur éditorial gelé). Tout écrivain de styleNotes
// passe par ces fonctions pures pour ne jamais effacer ni couper le bloc généré.
import { validateWritingProfile, LIMITS } from "./schema.js";
import { compileStyleNotes, extractFreeNotes, BLOCK_START, BLOCK_END, FREE_START, FREE_END } from "./compile.js";

const VOCAB_LINE = "Mots et expressions qui reviennent dans mes posts, à employer naturellement : ";
const clean = (s) => String(s ?? "").replace(/\r\n?/g, "\n").trim();

// Bloc généré présent dans un styleNotes (texte brut), ou "".
export function blockOf(styleNotes) {
  const s = String(styleNotes ?? "");
  const i = s.indexOf(BLOCK_START);
  if (i === -1) return "";
  const j = s.indexOf(BLOCK_END, i);
  return j === -1 ? s.slice(i).trim() : s.slice(i, j + BLOCK_END.length).trim();
}

// Ce que voit l'interface et ce que reçoivent les lecteurs à contexte court (MCP, compagnon) : les notes libres seules.
// Avec un profil enregistré, les notes libres complètes sont celles du profil (le texte compilé en omet les lignes en conflit).
export const publicStyleNotes = (styleNotes, writingProfile = null) => (typeof writingProfile?.freeNotes === "string" ? writingProfile.freeNotes : extractFreeNotes(styleNotes));

// L'utilisateur modifie ses notes libres : le bloc est conservé (recompilé si un profil existe, sinon recopié tel quel).
// current = { styleNotes, writingProfile } ; renvoie les champs à écrire. Lève une Error si le profil devient invalide.
export function withFreeNotes(current, newFree) {
  const free = clean(newFree);
  if (current?.writingProfile) {
    const profile = { ...current.writingProfile, freeNotes: free };
    return { styleNotes: compileStyleNotes(profile), writingProfile: validateWritingProfile(profile).profile };
  }
  const block = blockOf(current?.styleNotes);
  const out = [block, free && block ? `${FREE_START}\n${free}\n${FREE_END}` : free].filter(Boolean).join("\n\n");
  return { styleNotes: out || null };
}

// Ajout (import d'analyse de style) : s'ajoute aux notes libres existantes, plafonné sur la partie libre uniquement.
export function appendFreeNotes(current, added, max) {
  const base = publicStyleNotes(current?.styleNotes, current?.writingProfile);
  // Avec un profil, les notes libres sont bornées par le schéma (LIMITS.freeNotes) : on tronque ici plutôt que de refuser l'import.
  const cap = current?.writingProfile ? Math.min(max, LIMITS.freeNotes) : max;
  const merged = [base, clean(added)].filter(Boolean).join("\n\n").slice(0, cap);
  return withFreeNotes(current, merged);
}

// Enregistrement d'un profil complet (ou null pour le retirer). Les notes libres du profil priment si fournies,
// sinon on garde celles déjà saisies.
export function withWritingProfile(current, rawProfile) {
  if (rawProfile == null) {
    const free = extractFreeNotes(current?.styleNotes);
    return { styleNotes: free || null, writingProfile: null };
  }
  const input = { ...rawProfile };
  if (input.freeNotes === undefined) input.freeNotes = publicStyleNotes(current?.styleNotes, current?.writingProfile);
  // Le vocabulaire n'est pas dans les formulaires de réglages : on garde celui qui existe (jamais effacé par un enregistrement des réglages).
  if (input.vocabulary === undefined && Array.isArray(current?.writingProfile?.vocabulary)) input.vocabulary = current.writingProfile.vocabulary;
  const v = validateWritingProfile(input);
  if (!v.ok) { const e = new Error(v.errors.join(" ; ")); e.errors = v.errors; e.code = "invalid_writing_profile"; throw e; }
  return { styleNotes: compileStyleNotes(v.profile), writingProfile: v.profile };
}

// Vocabulaire repéré : remplace les termes détectés automatiquement (une nouvelle analyse les recalcule) et garde ceux que la personne a
// ajoutés à la main. selected : termes retenus [{ term, posts, of }] ; une chaîne = ajout manuel. mode : "refresh" | "set". Sans profil de rédaction, le vocabulaire
// n'est PAS enregistré dans un profil (créer un profil imposerait ses valeurs par défaut) : il rejoint les notes libres, sur une ligne.
// → champs à écrire (styleNotes, writingProfile) ; lève une Error si le profil devient invalide.
export function withVocabulary(current, selected, { mode = "refresh" } = {}) {
  const items = (Array.isArray(selected) ? selected : []).map((x) => (typeof x === "string" ? { term: x, manual: true } : x));
  if (!current?.writingProfile) {
    const terms = items.map((x) => x.term).filter(Boolean);
    // Une seule ligne de vocabulaire : un nouvel import remplace la précédente au lieu de s'y ajouter.
    const notes = publicStyleNotes(current?.styleNotes, null).split("\n").filter((l) => !l.startsWith(VOCAB_LINE));
    return terms.length ? withFreeNotes(current, [...notes, `${VOCAB_LINE}${terms.join(", ")}.`].filter(Boolean).join("\n")) : {};
  }
  // « refresh » (nouvelle analyse) : les termes détectés sont remplacés, les ajouts manuels restent ; « set » (édition à la main) : la liste envoyée fait foi.
  const kept = mode === "set" ? [] : (current.writingProfile.vocabulary ?? []).filter((x) => x.manual);
  const seen = new Set(items.map((x) => String(x.term).toLowerCase()));
  const vocabulary = [...items, ...kept.filter((x) => !seen.has(x.term.toLowerCase()))];
  const v = validateWritingProfile({ ...current.writingProfile, vocabulary });
  if (!v.ok) throw new Error(v.errors.join(" ; "));
  return { styleNotes: compileStyleNotes(v.profile), writingProfile: v.profile };
}
