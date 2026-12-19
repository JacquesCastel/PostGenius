import { NextResponse } from "next/server";
import { requireAgency, clientScope } from "@/lib/agency";
import { can } from "@/lib/orgRoles";
import { loadOrgDashboard } from "@/lib/orgDashboard";

// GET : tableau de bord de l'organisation (posts publiés, en attente, en erreur ; par semaine, par page et par voix). Propriétaire et administrateurs.
// ?days= 7, 30 (défaut), 90 ou 365 ; ?page= une page LinkedIn (urn) ou une voix personnelle (« person:ID »).
export const dynamic = "force-dynamic";

export async function GET(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!can(auth.role, "dashboard.read")) return NextResponse.json({ error: "Réservé au propriétaire et aux administrateurs." }, { status: 403 });
  const url = new URL(req.url);
  const page = url.searchParams.get("page");
  const data = await loadOrgDashboard({
    agencyId: auth.agencyId,
    clientWhere: clientScope(auth),
    restrictedUserId: auth.restricted ? auth.userId : null,
    days: url.searchParams.get("days"),
    page: page ? String(page).slice(0, 200) : null,
  });
  return NextResponse.json(data);
}
