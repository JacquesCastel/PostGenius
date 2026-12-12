import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { verifySignedRequest, SignedRequestError } from "@/lib/instagramSignedRequest";
import { deleteInstagramData } from "@/lib/instagramData";

// « Data Deletion Request Callback » exigé par Meta : appelée quand une personne demande la suppression de ses données
// depuis Instagram. La requête est SIGNÉE par Meta ; sans signature valide, rien n'est supprimé.
// Réponse attendue : { url, confirmation_code } (l'adresse mène à une page publique qui explique la suppression).
export async function POST(req) {
  const secret = process.env.INSTAGRAM_APP_SECRET;
  if (!secret) {
    console.error("[instagram] suppression refusée : INSTAGRAM_APP_SECRET absent, la signature de Meta ne peut pas être vérifiée.");
    return NextResponse.json({ error: "Non configuré." }, { status: 503 });
  }
  let payload;
  try {
    const params = new URLSearchParams(await req.text());
    payload = verifySignedRequest(params.get("signed_request"), secret);
  } catch (e) {
    if (!(e instanceof SignedRequestError)) console.error("Erreur data-deletion Instagram:", e?.message);
    return NextResponse.json({ error: "Requête non valide." }, { status: 400 });
  }
  const igUserId = String(payload.user_id ?? payload.instagram_user_id ?? "");
  if (igUserId) {
    try {
      const accounts = await prisma.instagramAccount.findMany({ where: { igUserId }, select: { userId: true } });
      for (const a of accounts) await deleteInstagramData(a.userId);
    } catch (e) {
      console.error("Erreur data-deletion Instagram:", e.message);
      return NextResponse.json({ error: "Suppression impossible pour le moment." }, { status: 500 });
    }
  }
  const code = crypto.randomBytes(8).toString("hex");
  const appUrl = process.env.APP_URL || "http://localhost:3000";
  return NextResponse.json({ url: `${appUrl}/suppression-donnees-instagram?code=${code}`, confirmation_code: code });
}
