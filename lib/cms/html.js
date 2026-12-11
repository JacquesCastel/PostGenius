// HTML autorisé dans les textes du site modifiables (administration → « Textes du site »). Liste blanche stricte, appliquée à l'enregistrement ET à l'affichage :
// <br> (retour à la ligne), <strong>/<b>, <em>/<i>, <u>, <sub>, <sup>, <mark>, <a href>. Tout autre balisage est retiré (le texte reste) ; les attributs sont
// supprimés, sauf href des liens (http, https, mailto ou adresse du site), qui reçoivent rel="noopener". Scripts et styles sont supprimés avec leur contenu.
// Pur : aucune dépendance.
const INLINE = new Set(["strong", "b", "em", "i", "u", "sub", "sup", "mark"]);
const DROP_WITH_CONTENT = /<(script|style|iframe|object|embed|noscript|template)\b[\s\S]*?<\/\1\s*>/gi;
const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;

const escapeText = (s) => s.replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escapeAttr = (s) => s.replace(/&(?!(?:amp|lt|gt|quot|#\d+);)/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Adresse de lien acceptée : http(s), mailto, ou adresse du site (« / », « # »). Jamais javascript:, data:, etc.
function hrefSur(brut) {
  const h = String(brut ?? "").trim().replace(/[\u0000- ]/g, "");
  if (!h) return null;
  if (/^(https?:\/\/|mailto:)/i.test(h)) return h;
  if (/^(\/(?!\/)|#)/.test(h)) return h;
  return null;
}

export const hasHtml = (t) => typeof t === "string" && /<\/?[a-zA-Z]/.test(t);

export function sanitizeHtml(input) {
  let s = String(input ?? "").replace(DROP_WITH_CONTENT, "").replace(/<!--[\s\S]*?-->/g, "");
  const out = [];
  const ouverts = []; // balises refermées dans l'ordre à la fin : jamais de balise laissée ouverte
  let dernier = 0;
  for (const m of s.matchAll(TAG)) {
    out.push(escapeText(s.slice(dernier, m.index)));
    dernier = m.index + m[0].length;
    const [, fermante, nomBrut, attrs] = m;
    const nom = nomBrut.toLowerCase();
    if (nom === "br") { if (!fermante) out.push("<br>"); continue; }
    if (INLINE.has(nom)) {
      if (fermante) { const i = ouverts.lastIndexOf(nom); if (i >= 0) { while (ouverts.length > i) out.push(`</${ouverts.pop()}>`); } }
      else { ouverts.push(nom); out.push(`<${nom}>`); }
      continue;
    }
    if (nom === "a") {
      if (fermante) { const i = ouverts.lastIndexOf("a"); if (i >= 0) { while (ouverts.length > i) out.push(`</${ouverts.pop()}>`); } continue; }
      const h = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(attrs);
      const href = h ? hrefSur(h[1] ?? h[2] ?? h[3]) : null;
      if (href) { ouverts.push("a"); out.push(`<a href="${escapeAttr(href)}" rel="noopener"${/^https?:/i.test(href) ? ' target="_blank"' : ""}>`); }
      continue; // lien sans adresse sûre : on garde le texte seul
    }
    // autre balise : retirée, son texte reste
  }
  out.push(escapeText(s.slice(dernier)));
  while (ouverts.length) out.push(`</${ouverts.pop()}>`);
  return out.join("");
}

// Texte brut d'un contenu HTML (données structurées, aperçus)
export function stripHtml(input) {
  return String(input ?? "").replace(DROP_WITH_CONTENT, "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}
