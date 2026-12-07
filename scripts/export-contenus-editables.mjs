// Export des contenus ÉDITABLES en base : LECTURE SEULE (aucune écriture, aucun contact, aucune donnée de personne).
// Contenus lus : articles (publiés ou non), pages à texte éditable (SiteContent « page-* » et « landing »).
// Jamais lus : comptes, messages de contact, sources, posts, jetons, quoi que ce soit lié à un utilisateur.
//
// PROCÉDURE : soumise à AUTORISATION EXPLICITE de Jacques (voir docs/arbitrages-v1/I-seo-routes-sitemap-export.md, §4). Ne se lance qu'avec EXPORT_AUTORISE=oui.
//   cd /opt/postgenius && EXPORT_AUTORISE=oui docker compose exec -T -e EXPORT_AUTORISE=oui app node --input-type=module - < scripts/export-contenus-editables.mjs > export-contenus.json
// La sortie ne contient aucun secret ; elle se vérifie par l'empreinte SHA-256 de chaque élément.
import { PrismaClient } from "@prisma/client";
import { createHash } from "node:crypto";

if (process.env.EXPORT_AUTORISE !== "oui") {
  console.error("Export refusé : définir EXPORT_AUTORISE=oui après autorisation explicite.");
  process.exit(2);
}
const prisma = new PrismaClient();
const sha = (s) => createHash("sha256").update(String(s ?? "")).digest("hex");
const articles = await prisma.article.findMany({ orderBy: { publishedAt: "asc" } });
const contenus = await prisma.siteContent.findMany({ where: { OR: [{ key: "landing" }, { key: { startsWith: "page-" } }] } });
const out = {
  genereLe: new Date().toISOString(),
  lectureSeule: true,
  articles: articles.map((a) => ({ slug: a.slug, publie: a.published, publieLe: a.publishedAt, modifieLe: a.updatedAt, titre: a.title, resume: a.excerpt, couverture: a.coverImage, contenu: a.content, sha256: sha(a.title + "\n" + a.excerpt + "\n" + a.content) })),
  contenusEditables: contenus.map((c) => ({ cle: c.key, modifieLe: c.updatedAt, valeur: c.value, sha256: sha(c.value) })),
};
console.log(JSON.stringify(out, null, 1));
await prisma.$disconnect();
