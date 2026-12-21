import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const page = src("app/app/page.js");
// L'écran « Résultats » seul : le panneau du coach (juste après) a son propre réglage de partage, qui écrit.
const screenStart = page.indexOf("function OrgResults()");
const screen = page.slice(screenStart, Math.min(...["function OrgKnowledgePanel()", "function OrgCoachPanel()", "// Journal d'audit de l'organisation"].map((m) => page.indexOf(m, screenStart)).filter((i) => i > 0)));

test("écran « Résultats » : branché sur la route, réservé par le droit, et déclaré comme vue de l'agence", () => {
  assert.match(screen, /\/api\/agency\/dashboard-org\?/);
  assert.match(screen, /status === 403/);
  assert.match(page, /section === "results" && <OrgResults \/>/);
  assert.match(page, /user\.agencyResults \? \[\{ id: "results", label: "Résultats"/);
  assert.match(src("app/api/auth/me/route.js"), /agencyResults: Boolean\(membership && can\(membership\.role, "dashboard\.read"\)\)/);
  // la vue est autorisée dans le menu de l'agence et refusée en vue client
  assert.match(page, /"followup", "results", "team", "org-coach", "org-knowledge", "org-roles", "org-security", "org-settings", "org-audit", "billing"/);
  assert.match(page, /\["billing", "clients", "queue", "followup", "results", "team", "planning", "org-coach", "org-knowledge", "org-roles", "org-security", "org-settings", "org-audit"\]/);
});

test("écran : pas de tendance sans 8 posts mesurés, pas de zéro à la place d'une absence de mesure", () => {
  assert.match(screen, /results\.enough \?/);
  assert.match(screen, /Pas assez de posts mesurés pour montrer une tendance/);
  assert.match(screen, /Pas de mesure/);
  assert.match(screen, /r\.rate != null/);
  assert.match(screen, /8 posts mesurés/);
});

test("écran : filtres période et page, quatre chiffres, tableau par page et par voix", () => {
  for (const t of ["Posts publiés", "En attente de validation", "Impressions", "En erreur", "Publications par semaine", "Par page et par voix", "Toutes les pages et voix"]) assert.ok(screen.includes(t), t);
  assert.match(screen, /\[7, "7 derniers jours"\], \[30,[^\]]*\], \[90,[^\]]*\], \[365,/);
  assert.doesNotMatch(screen, /\bauteurs?\b/i);
});

test("écran : aucune écriture, aucune donnée personnelle hors de la route", () => {
  assert.doesNotMatch(screen, /method: "(POST|PATCH|DELETE|PUT)"/);
});

test("la vue « results » est rendue par l'espace de l'agence", () => {
  assert.match(page, /\["clients", "queue", "followup", "results", "team", "planning", "org-coach", "org-knowledge", "org-roles", "org-security", "org-settings", "org-audit"\]\.includes\(view\) \? \(/);
});
