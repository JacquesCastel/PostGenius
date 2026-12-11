import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { memoClear } from "@/lib/memoCache";
import { requireAdmin } from "@/lib/admin";
import { SEO_PAGES } from "@/lib/cms/seoPages";
import { validateSeo, TITLE_MAX, DESCRIPTION_MAX, TITLE_ADVISED, DESCRIPTION_ADVISED } from "@/lib/cms/seo";

// Référencement des pages publiques (administration) : titre, description et indexation. Le code garde les valeurs d'origine ;
// seuls les remplacements sont enregistrés (SiteContent, clé « seo »).
// GET → { pages: [{ path, label, title, description, override }], limits }
// PUT { path, title, description, noindex } enregistre ; { path, reset: true } rétablit les valeurs d'origine de la page

async function lire() {
  const row = await prisma.siteContent.findUnique({ where: { key: "seo" } });
  try { const v = row?.value ? JSON.parse(row.value) : {}; return v && typeof v === "object" ? v : {}; } catch { return {}; }
}

export async function GET(req) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  const all = await lire();
  return NextResponse.json({
    pages: SEO_PAGES.map((p) => ({ ...p, override: all[p.path] ?? null })),
    limits: { titleMax: TITLE_MAX, descriptionMax: DESCRIPTION_MAX, titleAdvised: TITLE_ADVISED, descriptionAdvised: DESCRIPTION_ADVISED },
  });
}

export async function PUT(req) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const path = body?.path;
  let entry = null;
  if (body?.reset !== true) {
    const v = validateSeo(path, body);
    if (!v.ok) return NextResponse.json({ error: v.error }, { status: v.error === "Page inconnue." ? 404 : 400 });
    entry = v.entry;
  } else if (!SEO_PAGES.some((p) => p.path === path)) {
    return NextResponse.json({ error: "Page inconnue." }, { status: 404 });
  }
  const all = await lire();
  if (entry) all[path] = entry; else delete all[path];
  if (Object.keys(all).length) {
    const value = JSON.stringify(all);
    await prisma.siteContent.upsert({ where: { key: "seo" }, update: { value }, create: { key: "seo", value } });
  } else {
    await prisma.siteContent.deleteMany({ where: { key: "seo" } });
  }
  memoClear(); // la page publique affiche aussitôt la modification
  return NextResponse.json({ ok: true, override: entry });
}
