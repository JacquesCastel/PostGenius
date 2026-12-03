// Nettoyage typographique des textes générés : le tiret cadratin (—) et le demi-cadratin spacé ( – ) trahissent un texte écrit par une IA.
// Appliqué en sortie de chaque génération, en plus de la consigne donnée au modèle : la règle est donc garantie, pas seulement demandée.
// PUR : utilisable côté client comme côté serveur.

const DASH = "[—–]";

function cleanLine(line) {
  // Tiret de liste ou de réplique en début de ligne : simple trait d'union
  let s = line.replace(new RegExp(`^(\\s*)${DASH}\\s+`, "u"), "$1- ");
  // Incise entre deux tirets : parenthèses
  s = s.replace(new RegExp(`\\s+${DASH}\\s+([^—–\\n]{1,160}?)\\s+${DASH}\\s+`, "gu"), " ($1) ");
  // Incise en fin de ligne (« X — Y — ») ou tiret restant : virgule (deux-points si la suite explique, on reste neutre)
  s = s.replace(new RegExp(`\\s+${DASH}\\s+`, "gu"), ", ");
  s = s.replace(new RegExp(`\\s*${DASH}\\s*$`, "u"), "");
  // Tiret collé aux mots (« mot—mot ») : virgule
  s = s.replace(new RegExp(`(\\p{L})${DASH}(\\p{L})`, "gu"), "$1, $2");
  // Ponctuation doublée laissée par le remplacement (« ,, » ou « , . »)
  s = s.replace(/,\s*([,.;:!?])/g, "$1");
  return s;
}

export function stripAiDashes(text) {
  if (typeof text !== "string" || !/[—–]/.test(text)) return text;
  return text.split("\n").map(cleanLine).join("\n");
}

// Remplace en profondeur les champs texte d'un objet de génération (text, posts[].text, variants[].text)
export function stripAiDashesIn(obj, keys = ["text"]) {
  if (Array.isArray(obj)) return obj.map((x) => stripAiDashesIn(x, keys));
  if (!obj || typeof obj !== "object") return obj;
  const out = {};
  for (const [k, v] of Object.entries(obj)) out[k] = keys.includes(k) && typeof v === "string" ? stripAiDashes(v) : stripAiDashesIn(v, keys);
  return out;
}
