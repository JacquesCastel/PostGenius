import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { RISK_FEATURES } from "../lib/compliance.js";

// Garde-fou P0 : tant que lead_scoring, comment_reply_ai et auto_engagement sont désactivées (lib/complianceRegistry.js vide),
// aucune surface PUBLIQUE ne doit les promettre. Ce test lit les sources ; il ne remplace pas la relecture éditoriale.
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const PUBLIC = [
  "components/home/LegacyHome.js", "app/fonctionnalites/page.js", "app/comment-ca-marche/page.js",
  "lib/planFeatures.js", "lib/landing.js", "app/api/chat/route.js",
  "components/home/HomeV3.js", "lib/cms/accueil.js", "components/site/CapitalIllustration.js", "components/site/EnConstruction.js",
  "app/consultants-experts/page.js", "components/site/AgencesV3.js", "components/site/ProduitV3.js", "components/site/MethodeV3.js", "components/site/PreuvesV3.js", "components/site/DemonstrationsV3.js", "components/site/EntreprisesV3.js", "lib/produitFonctionnalites.js", "app/produit/fonctionnalites/page.js", "components/site/BandeauNiveau.js",
];
// Formulations qui promettent la fonction. Les interdits explicites de l'assistant (« Ne dis pas que… ») sont retirés avant l'analyse.
const PROMESSES = [
  /base de leads/i, /leads? (automatique|not[ée]s?)/i, /not[ée]s? par l['’]IA/i, /leads? et matching/i,
  /alerte \(cloche/i, /quand quelqu['’]un commente la page/i, /suggestions? dans votre voix/i,
  /commentez et réagissez/i, /commenter et réagir à n['’]importe/i, /leads automatiques/i,
];

test("le registre de conformité ne valide que lead_scoring : comment_reply_ai et auto_engagement restent désactivées, sans promesse publique", () => {
  assert.ok(Object.keys(RISK_FEATURES).includes("lead_scoring"));
  const reg = read("lib/complianceRegistry.js");
  assert.ok(reg.includes('feature: "lead_scoring"') && !reg.includes('feature: "comment_reply_ai"') && !reg.includes('feature: "auto_engagement"'));
  assert.ok(reg.includes("docs/phase2/validations/leads-sans-ia.md"), "validation rattachée à son document");
});

for (const f of PUBLIC) {
  test(`${f} : aucune promesse de fonction désactivée`, () => {
    const src = read(f).split("\n").filter((l) => !/Ne dis pas que/.test(l)).join("\n");
    for (const re of PROMESSES) assert.ok(!re.test(src), `${f} contient encore ${re}`);
  });
}

test("l'animation BrandMotion n'est plus servie au public", () => {
  assert.ok(!/<BrandMotion/.test(read("components/home/LegacyHome.js")));
  assert.match(read("app/motion/page.js"), /^\s*notFound\(\);/m);
});

test("publication autonome : aucune formulation « de bout en bout » ni « sans action de votre part »", () => {
  for (const f of ["lib/landing.js", "lib/footer-pages.js", "app/api/chat/route.js"]) {
    const src = read(f).split("\n").filter((l) => !/Ne dis jamais/.test(l)).join("\n");
    assert.ok(!/gérer de bout en bout|sans une action de votre part|aucune publication sans l['’]action/i.test(src), `${f} : formulation contradictoire`);
  }
});

test("l'assistant public : seule la formulation du prompt a changé (la logique de la route n'est pas touchée)", () => {
  const r = read("app/api/chat/route.js");
  for (const k of ["export async function POST", "NextResponse.json", "L'assistant n'a pas pu répondre."]) assert.ok(r.includes(k), k);
});

test("écran Leads : la qualification IA et les messages d'approche sont masqués quand la fonction est coupée", () => {
  const route = read("app/api/leads/route.js");
  assert.ok(route.includes('scoringAvailable: featureEnabled("lead_scoring")'), "la route indique si la qualification est disponible");
  const view = read("components/LeadsView.js");
  assert.ok(/\{scoringAvailable && <button[^\n]*data-testid="leads-score"/.test(view), "bouton de qualification conditionné");
  assert.ok(/\{scoringAvailable && <button[^\n]*data-testid="lead-approach"/.test(view), "bouton d'approche conditionné");
  assert.ok(view.includes('data-testid="leads-scoring-off"'), "message d'explication");
  assert.ok(!read("app/app/page.js").includes("Programmation et interactions LinkedIn"), "plus de promesse d'interactions dans l'offre Essentiel");
});
