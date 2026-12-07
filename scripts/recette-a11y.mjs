// Vérification d'accessibilité de la refonte (V2) : contrastes (WCAG AA) et navigation clavier. Usage : node scripts/recette-a11y.mjs http://localhost:3300
// Mesure approchée : couleur de texte calculée contre le premier fond opaque ancêtre ; les dégradés et images ne sont pas évalués.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(require.resolve("playwright", { paths: [execSync("npm root -g").toString().trim()] }))); }
const base = (process.argv[2] || "http://localhost:3300").replace(/\/$/, "");
const PAGES = ["/", "/produit", "/produit/methode", "/produit/verification", "/scoring", "/consultants-experts", "/agences", "/entreprises", "/demonstrations", "/preuves", "/tarifs", "/a-propos", "/contact"];
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
const rapport = [];
for (const c of PAGES) {
  await p.goto(base + c, { waitUntil: "networkidle" });
  const contraste = await p.evaluate(() => {
    const parse = (s) => (s.match(/[\d.]+/g) || []).map(Number);
    const lum = ([r, g, bl]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bl); };
    const fond = (el) => { for (let e = el; e; e = e.parentElement) { const v = parse(getComputedStyle(e).backgroundColor); if (v.length >= 3 && (v[3] ?? 1) > 0.95) return v; if (getComputedStyle(e).backgroundImage !== "none") return null; } return [255, 255, 255]; };
    const bad = new Map();
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      const t = n.textContent.trim(); if (!t) continue; const el = n.parentElement; const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || el.closest("[hidden], script, style")) continue;
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
      const fg = parse(cs.color); const bg = fond(el); if (!bg || fg.length < 3) continue;
      const a = fg[3] ?? 1; const mix = fg.slice(0, 3).map((v, i) => v * a + bg[i] * (1 - a));
      const l1 = lum(mix), l2 = lum(bg); const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      const px = parseFloat(cs.fontSize); const gros = px >= 24 || (px >= 18.66 && parseInt(cs.fontWeight) >= 700);
      if (ratio < (gros ? 3 : 4.5)) bad.set(t.slice(0, 50), ratio.toFixed(2));
    }
    return [...bad.entries()].slice(0, 6);
  });
  // navigation clavier : Tab jusqu'à 60 fois, focus toujours visible, pas de piège
  let sansIndicateur = 0, pas = 0, vus = new Set();
  await p.evaluate(() => document.activeElement?.blur());
  for (let i = 0; i < 60; i++) {
    await p.keyboard.press("Tab"); pas++;
    const s = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const cs = getComputedStyle(e); const vis = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none"; return { k: e.tagName + (e.getAttribute("href") || e.textContent || "").slice(0, 40), vis }; });
    if (!s) break; if (vus.has(s.k)) { if (vus.size > 3) break; } vus.add(s.k); if (!s.vis) sansIndicateur++;
  }
  rapport.push({ page: c, contrasteInsuffisant: contraste, arretsClavier: vus.size, sansIndicateurFocus: sansIndicateur });
}
await b.close();
let ko = 0;
for (const r of rapport) { console.log(`${r.page} · arrêts clavier ${r.arretsClavier} · sans indicateur ${r.sansIndicateurFocus} · contrastes < seuil : ${r.contrasteInsuffisant.length}`); for (const [t, v] of r.contrasteInsuffisant) console.log(`    ${v} « ${t} »`); if (r.contrasteInsuffisant.length) ko++; }
console.log(ko ? `${ko} page(s) avec contrastes à revoir` : "Contrastes conformes AA sur les pages mesurées");
