// D3 : disponibilité centralisée des fonctions soumises à la passerelle de conformité, masquage des parcours, contrôles serveur intacts.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const page = read("app/app/page.js");

test("GET /api/profile expose features calculé par featureEnabled (aucun second réglage)", () => {
  const r = read("app/api/profile/route.js");
  assert.match(r, /featureEnabled\(id\)/);
  assert.match(r, /Object\.keys\(RISK_FEATURES\)/);
  assert.match(r, /NextResponse\.json\(\{ profile, features \}\)/);
});

test("l'application lit features et considère une fonction absente comme indisponible", () => {
  assert.match(page, /setFeatures\(d\.features \?\? \{\}\)/);
  assert.match(page, /features\.auto_engagement === true/);
  assert.match(page, /features\.comment_reply_ai === true/);
  assert.doesNotMatch(page, /features\.auto_engagement !== false/);
});

test("EngageView, bouton Réagir et action Commenter du partage sont masqués sans auto_engagement", () => {
  assert.match(page, /features\.auto_engagement === true \? \(\s*<EngageView linkedin/);
  assert.match(page, /data-testid="engage-off"/);
  assert.match(page, /\{features\.auto_engagement === true && <button/);
  assert.match(page, /canEngage=\{features\.auto_engagement === true\}/);
  assert.match(read("components/ShareView.js"), /kind === "linkedin-post" && canEngage/);
});

test("la suggestion de réponse IA est masquée sans comment_reply_ai, la réponse manuelle reste", () => {
  assert.match(page, /canSuggest && <button type="button" onClick=\{\(\) => suggestReplies\(c\)\}/);
  assert.match(page, /\/api\/linkedin\/comments/);
});

test("menus : Commentaires et Mes leads ; plus de menu Interagir/Leads", () => {
  assert.doesNotMatch(page, /label: "Interagir"/);
  assert.doesNotMatch(page, /label: "Leads", icon: Users/);
  assert.match(page, /label: "Commentaires", icon: ThumbsUp/);
  assert.match(page, /label: "Mes leads", icon: Users/);
});

test("onboarding : plus de promesse de note IA des commentateurs", () => {
  assert.doesNotMatch(page, /l'IA compare la personne à cette description/);
  assert.match(page, /Elle sert de repère pour suivre vos contacts/);
});

test("notifications : « leads à qualifier » garde-fou ; renvois vers Commentaires", () => {
  const pc = read("lib/pageComments.js");
  assert.match(pc, /if \(!featureEnabled\("lead_scoring"\)\) return;/);
  assert.doesNotMatch(pc, /depuis « Interagir »/);
  assert.doesNotMatch(read("lib/teamEmails.js"), /depuis « Interagir »|Répondre depuis Interagir/);
});

test("contrôles serveur inchangés : la passerelle et le middleware ne sont pas modifiés, routes toujours gardées", async () => {
  const { complianceGate } = await import("../lib/compliance.js");
  for (const [m, p] of [["POST", "/api/leads/score"], ["POST", "/api/leads/abc/approach"], ["POST", "/api/linkedin/comments/suggest"], ["POST", "/api/linkedin/engage"]]) {
    const g = complianceGate(p, m, {}, []);
    assert.equal(g?.status, 403, `${m} ${p}`);
    assert.equal(g.body.code, "feature_disabled");
  }
  assert.equal(complianceGate("/api/linkedin/comments", "POST", {}, []), null);
  assert.equal(complianceGate("/api/leads", "POST", {}, []), null);
});

test("profil : plus de « Vos leads » ni de promesse de note des commentateurs", () => {
  assert.doesNotMatch(page, /notées dans votre base de leads|base de leads|l.IA compare la personne|title: "Vos leads"/);
  assert.match(page, /title: "Vos contacts"/);
  assert.doesNotMatch(read("components/LeadsView.js"), /étape « Vos leads »/);
  assert.doesNotMatch(read("app/api/admin/emails/automation/route.js"), /alimentent aussi la base de leads/);
});

test("onboarding et compagnon : plus de note des commentateurs", () => {
  assert.doesNotMatch(page, /notés par rapport à lui|sert à noter les personnes qui commentent|Étape 3 : cible et leads/);
  assert.doesNotMatch(read("lib/profileCompanion.js"), /sert à noter les personnes qui commentent/);
});

test("écran Contacts et profil : plus de « Qualifier vos leads » ni de « Base de leads »", () => {
  const lv = read("components/LeadsView.js");
  assert.doesNotMatch(lv, /Qualifier vos leads|"Base de leads"/);
  assert.match(lv, /Suivre vos contacts/);
  assert.doesNotMatch(page, /repérer vos leads|repérer ses leads/);
});

test("écran Contacts sans qualification : plus de promesse de note, de capture automatique ni de niveau", () => {
  const lv = read("components/LeadsView.js");
  assert.match(lv, /scoringAvailable\s*\n?\s*\?\s*\["Niveau le plus fréquent"/);
  assert.match(lv, /\["Contacts suivis"/);
  assert.match(lv, /leads\.some\(isLinkedInLead\) && <div[^>]*leads-retention-notice/);
  assert.match(lv, /Aucun contact pour l&apos;instant/);
  assert.match(lv, /Ajoutez à la main les personnes qui comptent pour vous/);
  assert.match(read("components/app/ShellV2.js"), /\["leads", "Mes leads"\]/);
});
