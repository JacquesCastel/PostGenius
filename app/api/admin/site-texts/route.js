import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { memoClear } from "@/lib/memoCache";
import { requireAdmin } from "@/lib/admin";
import { mergeTexts, validateTexts, onlyChanged } from "@/lib/cms/texts";
import { problemesContenu } from "@/lib/cms/garde";
import { PAGES } from "@/lib/cms/pages";

// Textes modifiables des pages publiques (administration). Le code garde les textes par défaut ; seuls les textes modifiés sont enregistrés.
// GET  ?page=accueil → { pages, page, title, defaults, texts (fusionnés), labels, flexible, modified }
// PUT  { page, texts } → valide la forme et le contenu, enregistre ; { page, reset: true } rétablit les textes du code

export async function GET(req) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  const pages = Object.entries(PAGES).map(([key, p]) => ({ key, title: p.title, href: p.href }));
  const key = new URL(req.url).searchParams.get("page") || pages[0].key;
  const def = PAGES[key];
  if (!def) return NextResponse.json({ error: "Page inconnue." }, { status: 404 });
  const row = await prisma.siteContent.findUnique({ where: { key: `texts:${key}` } });
  let saved = null;
  try { saved = row?.value ? JSON.parse(row.value) : null; } catch {}
  return NextResponse.json({
    pages, page: key, title: def.title, href: def.href,
    defaults: def.defaults, texts: saved ? mergeTexts(def.defaults, saved) : def.defaults,
    labels: def.labels, flexible: def.flexible, modified: Boolean(saved), updatedAt: row?.updatedAt ?? null,
  });
}

export async function PUT(req) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const def = PAGES[body?.page];
  if (!def) return NextResponse.json({ error: "Page inconnue." }, { status: 404 });
  const dbKey = `texts:${body.page}`;

  if (body.reset === true) {
    await prisma.siteContent.deleteMany({ where: { key: dbKey } });
    memoClear();
    return NextResponse.json({ ok: true, texts: def.defaults, modified: false });
  }

  const v = validateTexts(def.defaults, body.texts, { flexible: def.flexible });
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
  const interdits = problemesContenu(v.texts);
  if (interdits.length) {
    return NextResponse.json({ error: `Formulation refusée (fonction désactivée ou promesse que le site s'interdit) : ${interdits.join(", ")}. Reformulez.` }, { status: 400 });
  }
  const diff = onlyChanged(def.defaults, v.texts);
  if (!diff) {
    await prisma.siteContent.deleteMany({ where: { key: dbKey } }); // identique au code : rien à garder
  } else {
    const value = JSON.stringify(diff);
    await prisma.siteContent.upsert({ where: { key: dbKey }, update: { value }, create: { key: dbKey, value } });
  }
  memoClear(); // la page publique affiche aussitôt la modification
  return NextResponse.json({ ok: true, texts: v.texts, modified: Boolean(diff) });
}
