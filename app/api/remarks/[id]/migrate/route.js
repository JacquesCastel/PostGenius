import { NextResponse } from "next/server";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { migrateRemark } from "@/lib/remarkRules";

// Déplace une remarque vers le réglage structuré qu'elle exprime (hashtag → Niveau 3 · Charte, tutoiement → Niveau 1, etc.).
export async function POST(req, { params }) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { id } = await params;
  const r = await migrateRemark(userId, id);
  if (r.error) return NextResponse.json({ error: r.error, ...(r.code ? { code: r.code } : {}) }, { status: r.status });
  return NextResponse.json(r);
}
