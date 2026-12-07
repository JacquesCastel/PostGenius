// Audit éditorial des articles (LECTURE SEULE : aucune écriture). Sortie JSON : un objet par article publié ou brouillon.
//   cd /opt/postgenius && docker compose exec -T app node --input-type=module - < scripts/blog-audit-export.mjs > blog-audit.json
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const MOTS = ["lead", "prospect", "commentaire", "score", "note", "mcp", "claude", "chatgpt", "cursor", "chiffre", "algorithme", "garanti", "100 %", "%", "linkeepost", "essai", "€"];
const articles = await prisma.article.findMany({ orderBy: { publishedAt: "asc" } });
const out = articles.map((a) => {
  const c = a.content || "";
  const low = c.toLowerCase();
  return {
    slug: a.slug, published: a.published, publishedAt: a.publishedAt, updatedAt: a.updatedAt,
    title: a.title, titleLen: a.title.length, excerpt: a.excerpt, excerptLen: (a.excerpt || "").length, hasCover: !!a.coverImage,
    words: c.split(/\s+/).filter(Boolean).length,
    h2: [...c.matchAll(/^## (.+)$/gm)].map((m) => m[1]), h3: [...c.matchAll(/^### (.+)$/gm)].length, h1InBody: /^# /m.test(c),
    internalLinks: [...c.matchAll(/\]\((\/[^)\s]*)\)/g)].map((m) => m[1]),
    externalLinks: [...c.matchAll(/\]\((https?:[^)\s]*)\)/g)].map((m) => m[1]),
    imagesWithoutAlt: [...c.matchAll(/!\[\]\(/g)].length,
    motsASurveiller: Object.fromEntries(MOTS.map((m) => [m, low.split(m).length - 1]).filter(([, n]) => n > 0)),
  };
});
console.log(JSON.stringify(out, null, 1));
await prisma.$disconnect();
