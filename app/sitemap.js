import { prisma } from "@/lib/db";
import { memo, MEMO_TTL } from "@/lib/memoCache";
import { chargerOuvertures } from "@/lib/siteNavServer";
import { pagesPlanDuSite } from "@/lib/siteNav";
import { cibleRedirection } from "@/lib/redirections";
import { previewActif } from "@/lib/sitePreview";
import { getSeoOverrides } from "@/lib/cms/seo";

export const dynamic = "force-dynamic";

const SITE = (process.env.APP_URL || "https://vercea.app").replace(/\/$/, "");

const PAGES = [
  ["/", 1],
  ["/fonctionnalites", 0.9],
  ["/comment-ca-marche", 0.8],
  ["/scoring", 0.7],
  ["/tarifs", 0.9],
  ["/blog", 0.8],
  ["/contact", 0.5],
  ["/mentions-legales", 0.2],
  ["/cgu", 0.2],
  ["/confidentialite", 0.2],
  ["/suppression-donnees-instagram", 0.1],
  ["/securite", 0.4],
  ["/privacy-policy", 0.2],
];

// Pages publiques + articles de blog publiés
export default async function sitemap() {
  if (previewActif()) return []; // prévisualisation : aucune adresse annoncée aux moteurs
  // Base indisponible : le plan du site reste valable avec les pages fixes
  const articles = await memo("sitemap:articles", MEMO_TTL, () => prisma.article.findMany({ where: { published: true }, select: { slug: true, updatedAt: true }, orderBy: { publishedAt: "desc" } }), []);
  const ouvertures = await chargerOuvertures();
  const seo = await getSeoOverrides(); // une page marquée « ne pas indexer » dans l'administration n'est pas annoncée aux moteurs
  // Une adresse qui redirige (SITE_REDIRECTIONS=1) n'a pas sa place dans le plan du site : on y met sa destination.
  const pages = PAGES.filter(([path]) => !cibleRedirection(path, ouvertures));
  return [
    ...[...pages, ...pagesPlanDuSite(ouvertures)].filter(([path]) => !seo[path]?.noindex).map(([path, priority]) => ({ url: `${SITE}${path}`, priority })),
    ...articles.map((a) => ({ url: `${SITE}/blog/${a.slug}`, lastModified: a.updatedAt, priority: 0.6 })),
  ];
}
