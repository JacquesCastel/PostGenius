// Recette de préproduction avec la base réelle (lecture seule : uniquement des GET).
// Usage : PREVIEW_USER=... PREVIEW_PASS=... node scripts/recette-preprod.mjs https://preview.vercea.app [dossier de sortie]
// Produit un rapport Markdown : lien et contenu de l'article de correction, pages légales et Sécurité, FAQ, articles du blog,
// promesses devenues inexactes (fonctions désactivées, publication absolue, délai de suppression, ancien nom).
import { mkdirSync, writeFileSync } from "node:fs";
const base = (process.argv[2] || "").replace(/\/$/, "");
if (!base) { console.error("Indiquer l'URL de la préproduction."); process.exit(2); }
const out = process.argv[3] || "recette-preprod";
mkdirSync(out, { recursive: true });
const auth = process.env.PREVIEW_USER ? { Authorization: "Basic " + Buffer.from(`${process.env.PREVIEW_USER}:${process.env.PREVIEW_PASS || ""}`).toString("base64") } : {};
const get = async (chemin) => { const r = await fetch(base + chemin, { headers: auth, redirect: "follow" }); return { status: r.status, robots: r.headers.get("x-robots-tag"), html: await r.text() }; };
const texte = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#x27;|&#39;/g, " ").replace(/\s+/g, " ");
const MOTIFS = [
  ["ancien nom", /Linkee ?Post/i],
  ["« Vercea » sans accent", /Vercea(?![a-zé.])/],
  ["publication absolue", /Rien n.est publi[ée] sans/i],
  ["suppression sous 30 jours", /30 jours/i],
  ["notation de contacts / leads", /lead scoring|leads? not[ée]s?|noter (les|vos) (commentateurs|contacts)|base de leads/i],
  ["réponses aux commentaires", /répon(se|dre)s? aux commentaires|alertes? de commentaires/i],
  ["publication automatique", /publie automatiquement|partent automatiquement/i],
  ["interactions LinkedIn", /Interactions LinkedIn/i],
  ["Le plus choisi", /Le plus choisi/i],
  ["réponse sous 24 h", /sous 24 ?h|24 heures/i],
];
const lignes = [`# Recette de préproduction (base réelle)\n\nCible : ${base} — ${new Date().toISOString()}\n`];
const ko = [];
// 1. Indexation
const accueil = await get("/");
lignes.push(`## Indexation\n\n- Accueil : statut ${accueil.status}, X-Robots-Tag : ${accueil.robots || "ABSENT"}, meta robots noindex : ${/name="robots"[^>]*noindex/.test(accueil.html) ? "oui" : "NON"}`);
if (!accueil.robots) ko.push("En-tête X-Robots-Tag absent (Caddy)");
if (!/name="robots"[^>]*noindex/.test(accueil.html)) ko.push("meta robots noindex absente");
const rb = await get("/robots.txt"); lignes.push(`- robots.txt : ${/Disallow: \/\s/.test(rb.html + " ") ? "Disallow: /" : "À VÉRIFIER"}`);
// 2. Article de correction
const prev = await get("/preuves");
const lien = [...prev.html.matchAll(/href="(\/blog\/[^"]+)"/g)].map((m) => m[1]);
lignes.push(`\n## Preuves et article de correction\n\n- Liens vers le blog sur /preuves : ${lien.length ? lien.join(", ") : "AUCUN (l'article de correction n'est pas publié ou introuvable)"}`);
if (!lien.length) ko.push("Lien vers l'article de correction absent");
for (const l of lien) { const a = await get(l); lignes.push(`- ${l} : statut ${a.status}`); if (a.status !== 200) ko.push(`${l} : ${a.status}`); }
// 3. Pages légales, Sécurité, FAQ, Tarifs, Contact
const PAGES = ["/securite", "/cgu", "/confidentialite", "/mentions-legales", "/tarifs", "/contact", "/a-propos", "/preuves/test-e4"];
lignes.push("\n## Pages éditables en base : promesses à contrôler\n\n| Page | Statut | Motifs détectés |\n|---|---|---|");
for (const p of PAGES) {
  const r = await get(p); const t = texte(r.html);
  const trouves = MOTIFS.filter(([, re]) => re.test(t)).map(([n]) => n);
  lignes.push(`| ${p} | ${r.status} | ${trouves.join(", ") || "aucun"} |`);
  writeFileSync(`${out}/page${p.replace(/\//g, "_")}.txt`, t);
}
// 4. Articles du blog
const blog = await get("/blog");
const slugs = [...new Set([...blog.html.matchAll(/href="(\/blog\/[^"#?]+)"/g)].map((m) => m[1]))];
lignes.push(`\n## Articles du blog (${slugs.length} liens)\n\n| Article | Statut | Motifs détectés |\n|---|---|---|`);
for (const s of slugs) {
  const r = await get(s); const t = texte(r.html);
  const trouves = MOTIFS.filter(([, re]) => re.test(t)).map(([n]) => n);
  lignes.push(`| ${s} | ${r.status} | ${trouves.join(", ") || "aucun"} |`);
  if (r.status !== 200) ko.push(`${s} : ${r.status}`);
}
lignes.push(`\n## Anomalies bloquantes de la recette\n\n${ko.length ? ko.map((k) => `- ${k}`).join("\n") : "Aucune."}`);
writeFileSync(`${out}/RAPPORT.md`, lignes.join("\n") + "\n");
console.log(lignes.join("\n"));
