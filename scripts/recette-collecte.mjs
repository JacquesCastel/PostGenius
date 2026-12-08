// Collecte de recette (V2.1) : captures desktop et mobile, texte de chaque page, FAQ intégrales, tableau des offres, relevé SEO.
// Usage : node scripts/recette-collecte.mjs http://localhost:3300 <dossier de sortie>   (serveur lancé avec SITE_PREVIEW=1)
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(require.resolve("playwright", { paths: [execSync("npm root -g").toString().trim()] }))); }
const base = (process.argv[2] || "http://localhost:3300").replace(/\/$/, "");
const out = process.argv[3] || "recette-collecte";
const P = [["01-accueil", "/"], ["02-produit", "/produit"], ["03-methode", "/produit/methode"], ["04-verification", "/produit/verification"], ["05-scoring", "/scoring"], ["06-experts", "/consultants-experts"], ["07-agences", "/agences"], ["08-entreprises", "/entreprises"], ["09-demonstrations", "/demonstrations"], ["10-preuves", "/preuves"], ["11-test-e4", "/preuves/test-e4"], ["12-tarifs", "/tarifs"], ["13-a-propos", "/a-propos"], ["14-contact", "/contact"], ["15-securite", "/securite"]];
for (const d of ["captures-desktop", "captures-mobile", "pages"]) mkdirSync(`${out}/${d}`, { recursive: true });
const b = await chromium.launch();
const seo = ["| Page | Titre | Description | Canonical | Robots | H1 | JSON-LD |", "|---|---|---|---|---|---|---|"];
let faq = "# Questions fréquentes, réponses intégrales\n", offres = "";
for (const [taille, vp] of [["desktop", { width: 1280, height: 900 }], ["mobile", { width: 390, height: 844 }]]) {
  const p = await (await b.newContext({ viewport: vp, deviceScaleFactor: 1 })).newPage();
  for (const [n, u] of P) {
    await p.goto(base + u, { waitUntil: "networkidle" });
    await p.screenshot({ path: `${out}/captures-${taille}/${n}.jpg`, type: "jpeg", quality: 55, fullPage: true });
    if (taille !== "desktop") continue;
    const d = await p.evaluate(() => {
      const meta = (s) => document.querySelector(s)?.getAttribute("content") || "";
      const lignes = [...document.querySelectorAll("main h1,main h2,main h3,main h4,main p,main li,main summary,main td,main th")].filter((x) => !(x.tagName === "LI" && x.querySelector("p,h3,h4,li"))).map((x) => ({ t: x.tagName, s: x.textContent.replace(/\s+/g, " ").trim() })).filter((x) => x.s);
      const faqs = [...document.querySelectorAll("main details")].map((x) => [x.querySelector("summary")?.textContent.trim(), [...x.querySelectorAll("p")].map((q) => q.textContent.trim()).join("\n\n")]);
      const table = document.querySelector("main table");
      const rows = table ? [...table.querySelectorAll("tr")].map((r) => [...r.children].map((c) => c.querySelector("svg.lucide-check") ? "oui" : c.querySelector("svg.lucide-minus") ? "non" : c.textContent.replace(/\s+/g, " ").trim())) : [];
      const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { const j = JSON.parse(s.textContent); return [].concat(j["@graph"] || j).map((x) => x["@type"]).join("+"); } catch { return "invalide"; } }).join(", ");
      return { title: document.title, desc: meta('meta[name="description"]'), canon: document.querySelector('link[rel="canonical"]')?.href || "", robots: meta('meta[name="robots"]'), h1: document.querySelectorAll("h1").length, ld, lignes, faqs, rows };
    });
    const pre = { H1: "# ", H2: "## ", H3: "### ", H4: "#### ", LI: "- ", SUMMARY: "**Q. " };
    writeFileSync(`${out}/pages/${n}.md`, `<!-- URL : ${u} · titre : ${d.title} -->\n<!-- description : ${d.desc} -->\n\n` + d.lignes.map((x) => (pre[x.t] || "") + x.s + (x.t === "SUMMARY" ? "**" : "")).join("\n\n") + "\n");
    seo.push(`| ${u} | ${d.title} | ${d.desc.slice(0, 110)}${d.desc.length > 110 ? "…" : ""} | ${d.canon.replace(base, "")} | ${d.robots || "—"} | ${d.h1} | ${d.ld || "—"} |`);
    if (d.faqs.length) faq += `\n## ${u}\n\n` + d.faqs.map(([q, r]) => `**${q}**\n\n${r}\n`).join("\n");
    if (u === "/tarifs") offres = "# Offres et disponibilités par abonnement (page Tarifs, comparatif)\n\n" + d.rows.map((r, i) => `| ${r.join(" | ")} |` + (i === 0 ? `\n|${r.map(() => "---").join("|")}|` : "")).join("\n") + "\n";
  }
}
await b.close();
writeFileSync(`${out}/seo.md`, "# Relevé SEO\n\n" + seo.join("\n") + "\n");
writeFileSync(`${out}/faq.md`, faq);
writeFileSync(`${out}/offres.md`, offres);
console.log("collecte terminée :", out);
