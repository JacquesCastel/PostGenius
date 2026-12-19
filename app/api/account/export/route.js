import { NextResponse } from "next/server";
import { getUserId, getSessionData } from "@/lib/session";
import { buildExport, jsonSafe } from "@/lib/accountData";
import { rateLimit } from "@/lib/ratelimit";
import { recordAuditForUser } from "@/lib/audit";

// Export de toutes les données du compte (JSON). Réservé à la personne connectée elle-même : ni la vue support, ni l'utilisateur effectif
// d'une agence (le client n'est pas la personne connectée). 3 exports par heure.
export const dynamic = "force-dynamic";

export async function GET(req) {
  const session = await getSessionData(req);
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  if (session?.support || (session?.clientId && session.clientId !== userId)) {
    return NextResponse.json({ error: "L'export se fait depuis votre propre compte, hors vue support ou vue client." }, { status: 403 });
  }
  if (!rateLimit(`account-export:${userId}`, { limit: 3, windowMs: 3600_000 })) {
    return NextResponse.json({ error: "Trop d'exports sur la dernière heure. Réessayez plus tard." }, { status: 429 });
  }
  const data = await buildExport(userId);
  if (!data) return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
  void recordAuditForUser(userId, { kind: "data_exported", targetType: "account", targetId: userId });
  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(data, jsonSafe, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="vercea-export-${day}.json"`, "Cache-Control": "no-store" },
  });
}
