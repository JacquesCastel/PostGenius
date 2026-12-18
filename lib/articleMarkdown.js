// Version Markdown d'un article de blog (adresse /blog/<adresse>.md), pour les lecteurs automatiques et les assistants IA.
// Fichier PUR : le texte est celui de l'article tel que saisi dans l'Administration, sans mise en page du site.

export function adresseMarkdown(slug) {
  return `/blog/${slug}.md`;
}

function dateFr(d) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
}

// Les liens internes (« /produit/methode ») deviennent absolus : le fichier se lit hors du site.
export function articleEnMarkdown(a, site) {
  const base = String(site).replace(/\/$/, "");
  const corps = String(a.content || "").replace(/\r\n/g, "\n").replace(/\]\((\/[^)\s]*)\)/g, (_, chemin) => `](${base}${chemin})`).trim();
  const lignes = [`# ${a.title}`, ""];
  if (a.excerpt) lignes.push(`> ${a.excerpt}`, "");
  const infos = [];
  if (a.publishedAt) infos.push(`Publié le ${dateFr(a.publishedAt)}`);
  infos.push(`Article d'origine : ${base}/blog/${a.slug}`);
  lignes.push(infos.join(" · "), "", corps, "");
  return lignes.join("\n");
}
