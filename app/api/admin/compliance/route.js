import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { RISK_FEATURES, featureStatus } from "@/lib/compliance";

// État des fonctions à conformité non démontrée (lecture seule). On ne peut pas les activer d'ici : il faut une validation documentée
// dans lib/complianceRegistry.js ET le réglage serveur COMPLIANCE_FEATURES (voir lib/compliance.js).
export const dynamic = "force-dynamic";

export async function GET(req) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  return NextResponse.json({ features: Object.keys(RISK_FEATURES).map((id) => featureStatus(id)) }, { headers: { "Cache-Control": "no-store" } });
}
