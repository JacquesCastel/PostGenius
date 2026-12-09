import { prisma } from "@/lib/db";

export const SLUG_CORRECTION_CHIFFRES = "correction-ce-que-fait-reellement-le-controle-des-chiffres-de-vercea";

// Le lien vers l'article de correction n'est affiché que si l'article existe et est publié : jamais de lien mort.
// Sans base joignable (recette locale, préproduction vide), la rubrique Corrections reste complète sans le lien.
export async function articleCorrectionPublie() {
  try {
    const a = await prisma.article.findFirst({ where: { slug: SLUG_CORRECTION_CHIFFRES, published: true }, select: { slug: true, title: true } });
    return a ? { href: `/blog/${a.slug}`, titre: a.title } : null;
  } catch {
    return null;
  }
}
