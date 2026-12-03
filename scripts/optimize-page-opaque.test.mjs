// Régression : l'écran « Optimiser votre post » s'affichait comme une fenêtre translucide posée sur la page (le fond bg-slate-50 est rendu transparent dans le shell v2).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const read = (f) => fs.readFileSync(new URL(f, import.meta.url), "utf8");
test("la page d'optimisation a un fond opaque dans le shell v2", () => {
  assert.match(read("../app/app/page.js"), /className="app-fullpage fixed inset-0 z-50 bg-slate-50 overflow-y-auto"/);
  assert.match(read("../app/globals.css"), /\.app-v2 \.app-fullpage\.bg-slate-50 \{ background-color: var\(--v2-bg\); \}/);
});
