// Garde-fou des textes publics modifiables : les formulations que le dépôt interdit déjà dans ses sources (scripts/promesses-desactivees.test.mjs,
// scripts/site-refonte.test.mjs) sont refusées aussi à l'enregistrement depuis l'administration, sinon le CMS contournerait ces tests.
const INTERDITS = [
  // fonctions désactivées (lead_scoring, comment_reply_ai, auto_engagement) : aucune promesse publique
  [/base de leads/i, "une base de leads"], [/leads? (automatique|not[ée]s?)/i, "des leads automatiques ou notés"], [/not[ée]s? par l['’]IA/i, "des éléments notés par l'IA"],
  [/leads? et matching/i, "leads et matching"], [/alerte \(cloche/i, "une alerte (cloche…)"], [/quand quelqu['’]un commente la page/i, "une alerte quand quelqu'un commente la page"],
  [/suggestions? dans votre voix/i, "des suggestions de réponse dans votre voix"], [/commentez et réagissez/i, "« commentez et réagissez »"],
  [/commenter et réagir à n['’]importe/i, "« commenter et réagir à n'importe… »"], [/leads automatiques/i, "des leads automatiques"],
  // promesses absolues sur le contrôle des chiffres et la validation avant publication
  [/[Tt]out chiffre absent/, "« tout chiffre absent… »"], [/chiffres? absents?[^.]{0,60}(sont|est|serait) (systématiquement )?(signalés?|détectés?)/, "une détection exhaustive des chiffres absents"],
  [/jusqu['’]à votre relecture/, "« jusqu'à votre relecture »"], [/Rien n['’]est publié sans/, "« Rien n'est publié sans… »"], [/vous relisez avant toute publication/, "« vous relisez avant toute publication »"],
  // promesses de résultat et vocabulaire écarté de la refonte
  [/\bSSO\b/, "SSO"], [/gouvernance/i, "gouvernance"], [/\bviral/i, "viral"], [/gain de temps/i, "gain de temps"], [/\b10 ?x\b/i, "10x"], [/productivité/i, "productivité"],
];

// Textes (chaînes d'un objet de textes, à n'importe quelle profondeur) → liste de problèmes lisibles ; vide si tout est acceptable
export function problemesContenu(texts) {
  const trouves = new Set();
  const walk = (v) => {
    if (typeof v === "string") { for (const [re, nom] of INTERDITS) if (re.test(v)) trouves.add(nom); }
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(texts);
  return [...trouves];
}
