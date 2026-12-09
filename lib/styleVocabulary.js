// Vocabulaire d'un auteur, repéré dans ses anciens posts. PUR : aucune dépendance serveur, testable seul.
// Principe : c'est la RÉPÉTITION qui fait le style. Le code compte dans combien de posts revient chaque mot métier ou expression :
// un terme présent dans plusieurs posts est retenu, un terme présent dans un seul post vient probablement du sujet de ce post
// et est ignoré. L'IA n'invente rien : elle ne voit jamais ce comptage.

export const VOCAB_MIN_POSTS = 3; // au moins 3 posts…
export const VOCAB_MIN_SHARE = 0.2; // …et au moins 20 % des posts importés
export const VOCAB_MIN_CORPUS = 5; // en dessous, aucune fréquence n'est fiable
export const VOCAB_MAX_TERMS = 30;

const STOP = new Set(`a ai aie aient aies ait as au aux avec avez aviez avoir avons ayant c ça car ce ceci cela celle celles celui ces cet cette ceux chaque chez ci comme comment d dans de des deux doit donc dont du elle elles en encore entre es est et étaient était été étant être eu eux faire fait faut fois font hui ici il ils j je jamais jusqu l la là le les leur leurs lors lui m ma mais me même mes moi moins mon n ne ni non nos notre nous on ont ou où par parce pas peu peut plus pour pourquoi quand que quel quelle quelles quels qui quoi s sa sans se sera ses si sinon soit son sont sous sur t ta te tes toi ton toujours tous tout toute toutes très tu un une vers voici voilà vos votre vous y
aujourd hui bien aussi alors ainsi après avant autre autres beaucoup cependant ceux depuis déjà enfin ensuite être jamais juste maintenant moins parfois peut-être puis quelque quelques rien selon sera seront souvent sur tant toujours trop vraiment
and are but for from has have how not that the their this was were what when which with you your`.split(/\s+/));

const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");

// Découpe un post en phrases, puis en mots (minuscules). Retire liens, mentions et hashtags (ils ont leur propre réglage).
function sentencesOf(text) {
  const clean = String(text ?? "")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[#@][\p{L}\p{N}_]+/gu, " ");
  return clean
    .split(/[.!?…:;\n(){}\[\]«»"“”]+/u)
    .map((s) => (s.toLowerCase().match(/[\p{L}][\p{L}\p{N}-]*/gu) ?? []).filter(Boolean))
    .filter((w) => w.length > 0);
}

const isStop = (w) => STOP.has(w) || STOP.has(fold(w));
const goodWord = (w) => w.length >= 3 && !isStop(w) && !/^\d+$/.test(w);

// Termes d'un post : { clé sans accents → forme lisible } (une seule fois par post : on compte des posts, pas des occurrences)
function termsOfPost(text) {
  const out = new Map();
  for (const words of sentencesOf(text)) {
    for (let i = 0; i < words.length; i++) {
      // mot seul : 5 lettres au moins (évite le bruit)
      if (goodWord(words[i]) && words[i].length >= 5) out.set(fold(words[i]), words[i]);
      // expressions de 2 à 3 mots : ni début ni fin sur un mot vide (« architecture de sens » est permis, « de sens » non)
      for (const n of [2, 3]) {
        const g = words.slice(i, i + n);
        if (g.length < n || !goodWord(g[0]) || !goodWord(g[n - 1])) continue;
        out.set(g.map(fold).join(" "), g.join(" "));
      }
    }
  }
  return out;
}

// texts : tableau de textes (un par post). Renvoie { of, terms: [{ term, posts, of }], insufficient }.
// terms : du plus répandu au moins répandu, 30 au plus.
export function extractVocabulary(texts, { minPosts = VOCAB_MIN_POSTS, minShare = VOCAB_MIN_SHARE, max = VOCAB_MAX_TERMS } = {}) {
  const list = (Array.isArray(texts) ? texts : []).map((t) => String(t ?? "")).filter((t) => t.trim());
  const of = list.length;
  if (of < VOCAB_MIN_CORPUS) return { of, terms: [], insufficient: true };
  const need = Math.max(minPosts, Math.ceil(minShare * of));
  const count = new Map();
  const surface = new Map();
  for (const t of list) {
    for (const [key, shown] of termsOfPost(t)) {
      count.set(key, (count.get(key) ?? 0) + 1);
      if (!surface.has(key)) surface.set(key, shown);
    }
  }
  let kept = [...count].filter(([, c]) => c >= need).map(([key, c]) => ({ key, term: surface.get(key), posts: c }));
  // Une expression plus longue qui revient presque aussi souvent absorbe les termes plus courts qu'elle contient
  kept = kept.filter((a) => !kept.some((b) => b !== a && b.key.length > a.key.length && (` ${b.key} `).includes(` ${a.key} `) && b.posts >= 0.7 * a.posts));
  kept.sort((a, b) => b.posts - a.posts || b.term.length - a.term.length || a.term.localeCompare(b.term, "fr"));
  return { of, terms: kept.slice(0, max).map(({ term, posts }) => ({ term, posts, of })), insufficient: false };
}
