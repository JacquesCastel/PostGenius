import { prisma } from "@/lib/db";
import { memo, MEMO_TTL } from "@/lib/memoCache";
import { articleEnMarkdown } from "@/lib/articleMarkdown";

export const dynamic = "force-dynamic";

const SITE = (process.env.APP_URL || "https://vercea.app").replace(/\/$/, "");

// Version Markdown d'un article publié, servie à /blog/<adresse>.md (réécriture dans next.config.mjs).
export async function GET(_req, { params }) {
  const { slug } = await params;
  const a = await memo(`article:${slug}`, MEMO_TTL, () => prisma.article.findUnique({ where: { slug } }), null);
  if (!a || !a.published) return new Response("Article introuvable", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(articleEnMarkdown(a, SITE), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      // La page HTML reste la référence pour les moteurs de recherche : pas de doublon indexé.
      "X-Robots-Tag": "noindex",
      Link: `<${SITE}/blog/${a.slug}>; rel="canonical"`,
    },
  });
}
