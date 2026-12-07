// Recette globale du site commercial (lot S9). Usage :
//   node scripts/recette-site.mjs http://localhost:3300 preview   → toutes les pages ouvertes, noindex, qualité (h1, titre, canonical, alt, liens, débordement mobile)
//   node scripts/recette-site.mjs http://localhost:3300 prod      → serveur SANS SITE_V2/SITE_PREVIEW : les pages nouvelles répondent 404
// Nécessite Playwright (déjà installé dans l'environnement de développement). Ce n'est pas un test unitaire : il demande un serveur lancé.
// Les articles de blog vivent en base : sans base (préproduction vide, recette locale), lancer avec RECETTE_SANS_BASE=1 pour ne pas compter leurs liens comme cassés.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(require.resolve("playwright", { paths: [execSync("npm root -g").toString().trim()] }))); }

const base = (process.argv[2] || "http://localhost:3300").replace(/\/$/, "");
const mode = process.argv[3] || "preview";
const PAGES = ["/", "/produit", "/produit/methode", "/produit/verification", "/scoring", "/consultants-experts", "/agences", "/entreprises", "/demonstrations", "/preuves", "/preuves/test-e4", "/tarifs", "/blog", "/a-propos", "/contact", "/securite"];
const NOUVELLES = ["/consultants-experts", "/entreprises", "/demonstrations"];
const echecs = [];
const ko = (page, msg) => { echecs.push(`${page} : ${msg}`); };

const b = await chromium.launch();
const titres = new Map();
for (const chemin of PAGES) {
  if (mode === "prod") {
    const ctx = await b.newContext(); const p = await ctx.newPage();
    const r = await p.goto(base + chemin, { waitUntil: "domcontentloaded" });
    if (NOUVELLES.includes(chemin) && r.status() !== 404) ko(chemin, `attendu 404 sans interrupteur, reçu ${r.status()}`);
    if (!NOUVELLES.includes(chemin) && r.status() >= 400 && !["/produit", "/produit/methode", "/produit/verification", "/preuves", "/preuves/test-e4", "/a-propos", "/agences"].includes(chemin)) ko(chemin, `statut ${r.status()}`);
    await ctx.close(); continue;
  }
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  const erreurs = []; p.on("pageerror", (e) => erreurs.push(e.message));
  const r = await p.goto(base + chemin, { waitUntil: "networkidle" });
  if (r.status() !== 200) { ko(chemin, `statut ${r.status()}`); await ctx.close(); continue; }
  const m = await p.evaluate(() => ({
    h1: document.querySelectorAll("h1").length,
    titre: document.title,
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") || null,
    robots: document.querySelector('meta[name="robots"]')?.getAttribute("content") || "",
    lang: document.documentElement.lang,
    main: document.querySelectorAll("main").length,
    sansAlt: [...document.querySelectorAll("img")].filter((i) => !i.hasAttribute("alt")).length,
    liensVides: [...document.querySelectorAll("a")].filter((a) => !(a.textContent || "").trim() && !a.getAttribute("aria-label")).length,
    boutonsVides: [...document.querySelectorAll("button")].filter((a) => !(a.textContent || "").trim() && !a.getAttribute("aria-label")).length,
    debord: document.documentElement.scrollWidth - innerWidth,
    niveaux: [...document.querySelectorAll("h1,h2,h3,h4")].map((h) => Number(h.tagName[1])),
  }));
  if (m.h1 !== 1) ko(chemin, `${m.h1} balises h1 (attendu 1)`);
  if (!m.titre || m.titre.length < 8) ko(chemin, "titre absent ou trop court");
  if (titres.has(m.titre)) ko(chemin, `titre identique à ${titres.get(m.titre)}`); else titres.set(m.titre, chemin);
  if (!m.canonical) ko(chemin, "canonical absent");
  if (!/noindex/.test(m.robots)) ko(chemin, "préproduction : noindex absent");
  if (m.lang !== "fr") ko(chemin, `lang="${m.lang}"`);
  if (m.main !== 1) ko(chemin, `${m.main} éléments main`);
  if (m.sansAlt) ko(chemin, `${m.sansAlt} image(s) sans alt`);
  if (m.liensVides) ko(chemin, `${m.liensVides} lien(s) sans texte`);
  if (m.boutonsVides) ko(chemin, `${m.boutonsVides} bouton(s) sans nom`);
  if (m.debord > 0) ko(chemin, `débordement horizontal mobile de ${m.debord}px`);
  for (let i = 1; i < m.niveaux.length; i++) if (m.niveaux[i] - m.niveaux[i - 1] > 1) { ko(chemin, `saut de niveau de titre h${m.niveaux[i - 1]} → h${m.niveaux[i]}`); break; }
  if (erreurs.length) ko(chemin, `erreur JS : ${erreurs[0]}`);
  // liens internes : aucun ne doit mener à une erreur
  const hrefs = await p.evaluate(() => [...new Set([...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")).filter((h) => h.startsWith("/") && !h.startsWith("//")).map((h) => h.split("#")[0] || "/"))]);
  for (const h of hrefs) { if (h.startsWith("/api") || (h.startsWith("/blog/") && process.env.RECETTE_SANS_BASE) || h.startsWith("/app") || h === "/beta") continue; const rr = await ctx.request.get(base + h); if (rr.status() >= 400) ko(chemin, `lien interne ${h} → ${rr.status()}`); }
  await ctx.close();
}
await b.close();
console.log(echecs.length ? `ÉCHECS (${echecs.length}) :\n- ${echecs.join("\n- ")}` : `Recette ${mode} : tout est conforme (${PAGES.length} pages).`);
process.exit(echecs.length ? 1 : 0);
