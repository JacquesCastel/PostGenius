import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { withVocabulary, publicStyleNotes } from "@/lib/writingProfile/index.js";

// Vocabulaire de l'auteur (mots métier et expressions qui reviennent dans ses posts) : la liste envoyée fait foi.
// Les termes déjà connus gardent leur score (« revient dans 7 posts sur 10 ») ; un terme ajouté ici est marqué manuel.

export async function PUT(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  if (!Array.isArray(body.terms)) return NextResponse.json({ error: "Liste de termes attendue." }, { status: 400 });

  const current = await prisma.user.findUnique({ where: { id: userId }, select: { styleNotes: true, writingProfile: true } });
  if (!current) return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
  const known = new Map((current.writingProfile?.vocabulary ?? []).map((x) => [x.term.toLowerCase(), x]));
  const items = body.terms.filter((t) => typeof t === "string").map((t) => t.replace(/\s+/g, " ").trim()).filter(Boolean).map((t) => known.get(t.toLowerCase()) ?? t);
  let upd;
  try { upd = withVocabulary(current, items, { mode: "set" }); }
  catch (e) { return NextResponse.json({ error: `Vocabulaire invalide : ${e.message}`, code: "invalid_vocabulary" }, { status: 400 }); }

  const profile = await prisma.user.update({ where: { id: userId }, data: upd, select: { styleNotes: true, writingProfile: true } });
  return NextResponse.json({ vocabulary: profile.writingProfile?.vocabulary ?? [], styleNotes: publicStyleNotes(profile.styleNotes, profile.writingProfile) || null });
}
