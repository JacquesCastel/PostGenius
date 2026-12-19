import { NextResponse } from "next/server";
import { requireAgency } from "@/lib/agency";
import { listAudit } from "@/lib/audit";
import { can } from "@/lib/orgRoles";

// GET : journal d'audit de l'organisation, du plus récent au plus ancien. Réservé au propriétaire et aux administrateurs.
// ?take= (1 à 200, 100 par défaut) ; ?before= (date ISO) pour la page suivante.
export async function GET(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!can(auth.role, "audit.read")) return NextResponse.json({ error: "Réservé au propriétaire et aux administrateurs." }, { status: 403 });
  const url = new URL(req.url);
  const events = await listAudit(auth.agencyId, { take: url.searchParams.get("take"), before: url.searchParams.get("before") });
  return NextResponse.json({ events });
}
