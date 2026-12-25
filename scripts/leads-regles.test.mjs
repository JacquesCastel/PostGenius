import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { keywords, scoreByRules, approachByRules, commentSignal } from "../lib/leadsRules.js";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const CRIT = "Cible sur LinkedIn : dirigeants de PME, directeurs marketing\nUn bon lead : responsable communication d'une PME";

test("mots utiles : sans accent, sans mots vides, sans pluriel simple", () => {
  const k = keywords("Dirigeants de PME en France, directrice communication");
  assert.ok(k.includes("dirigeant") && k.includes("communication") && k.includes("directrice"));
  assert.ok(!k.includes("france") && !k.includes("pme"));
});

test("niveaux : poste qui correspond + besoin exprimé = excellent ; inconnu sans commentaire = faible", () => {
  const a = scoreByRules({ headline: "Directeur marketing", company: "Acme", commentText: "Pouvez-vous me contacter ? J'ai besoin d'aide." }, CRIT);
  assert.equal(a.level, "excellent");
  assert.match(a.reason, /correspond à vos critères/);
  const b = scoreByRules({ headline: null, company: null, commentText: "Bravo" }, CRIT);
  assert.equal(b.level, "faible");
  assert.match(b.reason, /ne sont pas connus/);
  assert.equal(scoreByRules({ headline: "Consultant communication", commentText: "Bravo" }, CRIT).level, "moyen");
});

test("l'explication ne dit que ce qui est vrai ; signal de commentaire", () => {
  assert.equal(commentSignal("Quel est votre tarif ?"), "demande un prix ou un devis");
  assert.equal(commentSignal("Super post"), null);
});

test("approche : modèle fixe, prénom local, relecture par l'utilisateur", () => {
  const out = approachByRules({ lead: { headline: "DG", commentText: "Intéressant, comment faire ?" }, sender: { companyName: "Wharf" }, firstName: "Camille" });
  assert.match(out.message, /^Bonjour Camille,/);
  assert.ok(out.signal && out.probleme);
});

test("aucun appel à une IA pour les leads", () => {
  for (const f of ["lib/leads.js", "lib/leadsRules.js", "app/api/leads/score/route.js", "app/api/leads/[id]/approach/route.js"]) {
    const s = read(f);
    assert.doesNotMatch(s, /anthropic|ANTHROPIC|claudeJson|openai/i, f);
  }
  assert.match(read("lib/footer-pages.js"), /aucune donnée d'un commentateur n'est transmise à un fournisseur d'intelligence artificielle/);
});

test("la porte de conformité reste en place", () => {
  assert.match(read("lib/leads.js"), /if \(!featureEnabled\("lead_scoring"\)\) return 0;/);
  const reg = read("lib/complianceRegistry.js");
  assert.ok(reg.includes('feature: "lead_scoring"') && !reg.includes('feature: "comment_reply_ai"') && !reg.includes('feature: "auto_engagement"'), "seule lead_scoring est validée");
});
