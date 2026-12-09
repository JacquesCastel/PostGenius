// Garde-fous APRÈS génération : ce qu'un modèle de langage ne garantit pas, le code le garantit. PUR et déterministe.
// applyWritingRules(texte, profil) → { text, changes[], violations[] }
//  - changes : corrections appliquées automatiquement (emojis, tirets, graphies, hashtags, typographie française) ;
//  - violations : écarts non corrigeables sans réécrire (chute, expressions interdites, longueur), à signaler ou à faire régénérer.
import { validateWritingProfile } from "./schema.js";

const NBSP = " ";
const PICTO = /(?:\p{Extended_Pictographic}|[✀-➿])(?:️|‍\p{Extended_Pictographic})*️?/gu;
const HASHTAG = /(?<![\p{L}\p{N}_&])#[\p{L}\p{N}_]+/gu;
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function tidy(text) {
  return text.replace(/[ \t]{2,}/g, " ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/ +([,.])/g, "$1").trim();
}

function removeEmojis(text, profile, changes) {
  const policy = profile.emoji.policy;
  const allowed = new Set(profile.emoji.symbolsAllowed);
  let count = 0, kept = 0;
  const out = text.replace(PICTO, (m) => {
    if (policy === "symbols" && allowed.has(m)) return m;
    if (policy === "moderate" && kept < profile.emoji.maxPerPost) { kept++; return m; }
    count++;
    return "";
  });
  if (count) changes.push({ rule: "emoji", count });
  return count ? tidy(out) : out;
}

function removeDashes(text, profile, changes) {
  if (profile.typography.allowEmDash) return text;
  let count = 0;
  const bump = (s) => { count++; return s; };
  let out = text.replace(/^[ \t]*[—–][ \t]*/gm, () => bump(""));            // tiret de dialogue en début de ligne
  out = out.replace(/[ \t]*—[ \t]*/g, () => bump(", "));                     // cadratin : incise remplacée par une virgule
  out = out.replace(/[ \t]+–[ \t]+/g, () => bump(", "));                     // demi-cadratin entouré d'espaces ; « 2020–2024 » est conservé
  if (count) changes.push({ rule: "tiret cadratin", count });
  return out;
}

function applyOrthography(text, profile, changes) {
  let out = text, total = 0;
  for (const r of profile.orthography) {
    for (const bad of r.neverWrite) {
      const re = new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRe(bad)}(?![\\p{L}\\p{N}_])`, r.caseSensitive ? "gu" : "giu");
      out = out.replace(re, () => { total++; return r.write; });
    }
  }
  if (total) changes.push({ rule: "graphies imposées", count: total });
  return out;
}

export const noHashtags = (p) => p.hashtags.mode === "none" || p.hashtags.max === 0 || p.hashtags.position === "none";

function applyHashtags(text, profile, changes) {
  const h = profile.hashtags;
  const exact = new Map(h.list.map((x) => [x.toLowerCase(), x]));
  const seen = new Set();
  let changed = 0;
  const out = text.replace(HASHTAG, (tag) => {
    const key = tag.toLowerCase();
    let keep = null;
    if (noHashtags(profile)) keep = null;
    else if (h.mode === "closedList") keep = exact.get(key) ?? null;
    else keep = tag;
    if (keep && (seen.has(key) || seen.size >= h.max)) keep = null;
    if (keep) seen.add(key);
    if (keep !== tag) changed++;
    return keep ?? "";
  });
  if (changed) changes.push({ rule: "hashtags", count: changed });
  return changed ? tidy(out) : out;
}

function frenchTypography(text, changes) {
  let count = 0;
  const fix = (s) => {
    let o = s;
    const step = (re, rep) => { o = o.replace(re, (...a) => { count++; return typeof rep === "function" ? rep(...a) : rep; }); };
    step(/\.{3}/g, "…");
    step(/[“"]([^"”\n]+)[”"]/g, (_, inner) => `«${NBSP}${inner.trim()}${NBSP}»`);
    step(/«[ \t]+/g, `«${NBSP}`);
    step(/[ \t]+»/g, `${NBSP}»`);
    step(/([^\s  ;!?:])[ \t  ]*([;!?]+)(?=$|[\s»)\]”’])/g, (_, a, b) => `${a}${NBSP}${b}`);
    step(/([^\s  ;!?:\d])[ \t  ]*:(?=\s|$)/g, (_, a) => `${a}${NBSP}:`);
    return o;
  };
  // Les adresses sont laissées intactes
  const out = text.split(/(https?:\/\/\S+|www\.\S+)/g).map((seg, i) => (i % 2 ? seg : fix(seg))).join("");
  // Une règle qui ne change rien ne doit pas être comptée : on compare au texte d'origine
  if (out !== text && count) changes.push({ rule: "typographie française", count });
  return out;
}

export function applyWritingRules(text, raw) {
  const v = validateWritingProfile(raw);
  if (!v.ok) throw new Error(`profil de rédaction invalide : ${v.errors.join(" ; ")}`);
  const profile = v.profile;
  const changes = [];
  let out = String(text ?? "");
  out = removeEmojis(out, profile, changes);
  out = removeDashes(out, profile, changes);
  out = applyOrthography(out, profile, changes);
  out = applyHashtags(out, profile, changes);
  if (profile.typography.frenchStrict && profile.language === "fr") out = frenchTypography(out, changes);
  out = out.replace(/[ \t]+$/gm, "").trim();
  return { text: out, changes, violations: checkWritingRules(out, profile) };
}

// Écarts qu'on ne corrige pas automatiquement.
export function checkWritingRules(text, profile) {
  const violations = [];
  const body = text.split("\n").filter((l) => !/^\s*(#[\p{L}\p{N}_]+\s*)+$/u.test(l)).join("\n").trim();
  const last = body.split("\n").filter(Boolean).pop() ?? "";
  if (profile.closing.style === "conclusiveStatement" && /\?/.test(body)) violations.push({ rule: "chute", message: "Le post contient une question alors que la chute demandée est une affirmation." });
  if (profile.closing.style === "reflectiveQuestion" && !/\?\s*[»”)"]*\s*$/.test(last)) violations.push({ rule: "chute", message: "Le post ne se termine pas par une question." });
  const low = text.toLowerCase();
  for (const phrase of profile.bannedPhrases) if (low.includes(phrase.toLowerCase())) violations.push({ rule: "expression interdite", message: `« ${phrase} » est présent.` });
  const max = profile.length?.defaultMaxChars;
  if (max && text.length > max) violations.push({ rule: "longueur", message: `${text.length} caractères pour ${max} au maximum.` });
  return violations;
}
