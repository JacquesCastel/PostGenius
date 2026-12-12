import { NextResponse } from "next/server";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { deleteInstagramData } from "@/lib/instagramData";

// POST : « Supprimer mes données Instagram » (compte connecté ; dans l'espace d'un client d'agence, ce client seulement).
export async function POST(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const deleted = await deleteInstagramData(userId);
  return NextResponse.json({ ok: true, deleted });
}
