// Textes modifiables des pages publiques (administration → « Textes du site »).
// Principe : chaque page a un objet de textes PAR DÉFAUT, écrit dans le code (lib/cms/accueil.js…), qui reste la référence. L'administration
// n'enregistre que les textes modifiés (SiteContent, clé « texts:<page> »), fusionnés sur les défauts à l'affichage. Toute valeur absente,
// de mauvaise forme ou illisible retombe sur le défaut : la page ne casse jamais, et « Rétablir » revient au texte du code.
// Les parties de ce fichier SANS accès à la base (mergeTexts, validateTexts) sont pures : elles se testent sans serveur.

import { hasHtml, sanitizeHtml } from "./html.js";

export const MAX_TEXT = 4000; // caractères par texte
export const MAX_ITEMS = 40; // éléments par liste

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

// Texte propre : chaîne, sans caractères de contrôle, bornée
// Un texte qui contient du HTML est nettoyé (liste blanche de lib/cms/html.js : retours à la ligne, gras, italique, liens) ; le balisage est compté dans la limite.
const clean = (v) => {
  if (typeof v !== "string") return null;
  const t = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, MAX_TEXT);
  return hasHtml(t) ? sanitizeHtml(t).trim() : t;
};

// Fusionne `saved` sur `defaults` en ne gardant que ce qui a la même forme. Les listes (tableaux) remplacent le défaut en entier quand
// chaque élément a la forme de l'élément type (le premier du défaut) ; les objets et les textes d'un élément se fusionnent clé par clé.
export function mergeTexts(defaults, saved) {
  if (typeof defaults === "string") {
    const s = clean(saved);
    return s ? s : defaults; // un texte vidé revient au défaut
  }
  if (Array.isArray(defaults)) {
    if (!Array.isArray(saved) || !saved.length || saved.length > MAX_ITEMS) return defaults;
    const model = defaults[0];
    const out = saved.map((item, i) => mergeTexts(defaults[i] ?? model, item));
    return out;
  }
  if (isObj(defaults)) {
    const out = {};
    for (const k of Object.keys(defaults)) out[k] = mergeTexts(defaults[k], isObj(saved) ? saved[k] : undefined);
    return out;
  }
  return defaults; // nombre, booléen… : jamais modifiable
}

// Valide ce que l'administration envoie : { ok, texts } (texts = ce qu'il faut enregistrer) ou { ok: false, error }.
// Même forme que les défauts, textes non vides, mêmes bornes. `flexible` : chemins de listes dont on peut ajouter et retirer des éléments.
export function validateTexts(defaults, input, { flexible = [] } = {}) {
  const errors = [];
  const walk = (def, val, path) => {
    if (typeof def === "string") {
      const s = clean(val);
      if (!s) { errors.push(`« ${path} » : texte vide.`); return def; }
      return s;
    }
    if (Array.isArray(def)) {
      if (!Array.isArray(val) || !val.length) { errors.push(`« ${path} » : liste vide.`); return def; }
      if (val.length > MAX_ITEMS) { errors.push(`« ${path} » : trop d'éléments (${MAX_ITEMS} au plus).`); return def; }
      if (!flexible.includes(path) && val.length !== def.length) { errors.push(`« ${path} » : le nombre d'éléments est fixe (${def.length}).`); return def; }
      return val.map((item, i) => walk(def[i] ?? def[0], item, `${path}[${i + 1}]`));
    }
    if (isObj(def)) {
      const out = {};
      for (const k of Object.keys(def)) out[k] = walk(def[k], isObj(val) ? val[k] : undefined, path ? `${path}.${k}` : k);
      return out;
    }
    return def;
  };
  const texts = walk(defaults, input, "");
  return errors.length ? { ok: false, error: errors.slice(0, 5).join(" ") } : { ok: true, texts };
}

// Ne garde dans `texts` que ce qui diffère des défauts (l'enregistrement reste petit et un texte inchangé suit les évolutions du code)
export function onlyChanged(defaults, texts) {
  if (typeof defaults === "string" || !defaults || typeof defaults !== "object") return texts === defaults ? undefined : texts;
  if (Array.isArray(defaults)) return JSON.stringify(defaults) === JSON.stringify(texts) ? undefined : texts;
  const out = {};
  for (const k of Object.keys(defaults)) {
    const d = onlyChanged(defaults[k], texts?.[k]);
    if (d !== undefined) out[k] = d;
  }
  return Object.keys(out).length ? out : undefined;
}

// ---- Base de données (importée à la demande : les tests des fonctions pures n'ont pas besoin de Prisma) ----
export async function getTexts(page, defaults) {
  try {
    const [{ prisma }, { memo, MEMO_TTL }] = await Promise.all([import("../db"), import("../memoCache")]);
    const saved = await memo(`texts:${page}`, MEMO_TTL, async () => {
      const row = await prisma.siteContent.findUnique({ where: { key: `texts:${page}` } });
      if (!row?.value) return null;
      try { return JSON.parse(row.value); } catch { return null; }
    }, null);
    return saved ? mergeTexts(defaults, saved) : defaults;
  } catch {
    return defaults;
  }
}
