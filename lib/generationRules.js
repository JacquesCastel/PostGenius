// Garanties APRÈS génération du profil de rédaction : applique applyWritingRules aux textes renvoyés par le moteur éditorial.
// PUR (aucune lecture de base) ; le moteur (app/api/generate/route.js, gelé) n'est pas modifié : app/api/generate-regles/route.js l'enveloppe.
import { validateWritingProfile } from "./writingProfile/schema.js";
import { applyWritingRules } from "./writingProfile/post.js";

// Corps de réponse du moteur : { text } (post simple), { variants: [{text}] } ou { posts: [{text}] }.
// Renvoie { body, report } ; body est inchangé (même référence) quand il n'y a rien à faire.
export function applyRulesToGeneration(body, rawProfile) {
  if (!body || typeof body !== "object" || !rawProfile) return { body, report: null };
  const v = validateWritingProfile(rawProfile);
  if (!v.ok) return { body, report: null };
  const profile = v.profile;
  const report = [];
  const fix = (item, index) => {
    if (!item || typeof item.text !== "string") return item;
    const r = applyWritingRules(item.text, profile);
    if (r.changes.length || r.violations.length) report.push({ index, changes: r.changes, violations: r.violations });
    return r.text === item.text ? item : { ...item, text: r.text };
  };
  let out = body;
  if (typeof body.text === "string") out = fix(body, 0);
  else if (Array.isArray(body.variants)) out = { ...body, variants: body.variants.map(fix) };
  else if (Array.isArray(body.posts)) out = { ...body, posts: body.posts.map(fix) };
  if (out === body && !report.length) return { body, report: null };
  return { body: report.length ? { ...out, writingRules: report } : out, report };
}

// Un seul texte (campagne, événement, réécriture) : { text, report } ; report = null quand rien n'a été corrigé ni relevé.
// Le texte est renvoyé tel quel sans profil valide.
export function applyRulesToText(text, rawProfile) {
  if (typeof text !== "string" || !text || !rawProfile) return { text, report: null };
  const v = validateWritingProfile(rawProfile);
  if (!v.ok) return { text, report: null };
  const r = applyWritingRules(text, v.profile);
  return { text: r.text, report: r.changes.length || r.violations.length ? { changes: r.changes, violations: r.violations } : null };
}
