import { NextResponse } from "next/server";
import { runDuePublications } from "@/lib/scheduler";
import { cronAuthorized } from "@/lib/cronAuth";

// Publication des posts programmés arrivés à échéance.
// En production (Vercel) : appelé par Vercel Cron (voir vercel.json).
// Protégé par CRON_SECRET (Vercel l'envoie en Authorization: Bearer) : obligatoire en production, voir lib/cronAuth.js.

export const dynamic = "force-dynamic";

export async function GET(req) {
  if (!cronAuthorized(req.headers.get("authorization"))) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const results = await runDuePublications();
  return NextResponse.json(results);
}
