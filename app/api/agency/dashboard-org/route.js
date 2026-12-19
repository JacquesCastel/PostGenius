import { NextResponse } from "next/server";
import { requireAgency, clientScope } from "@/lib/agency";
import { can } from "@/lib/orgRoles";
import { loadOrgDashboard } from "@/lib/orgDashboard";
import { dashboardCsv } from "@/lib/orgDashboardCsv";
import { recordAudit } from "@/lib/audit";

// GET : tableau de bord de l'organisation (posts publiés, en attente, en erreur ; par semaine, par page et par voix). Propriétaire et administrateurs.
// ?format=csv pour l'export ; ?days= 7, 30 (défaut), 90 ou 365 ; ?page= une page LinkedIn (urn) ou une voix personnelle (« person:ID »).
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
  if (url.searchParams.get("format") === "csv") {
    // Export : mêmes filtres que l'écran ; l'export lui-même est tracé dans le journal d'audit
    void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "data_exported", targetType: "dashboard", meta: { vue: "résultats", jours: data.period.days, lignes: data.rows.length } });
    const day = new Date().toISOString().slice(0, 10);
    return new NextResponse(dashboardCsv(data), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="resultats-organisation-${day}.csv"`, "Cache-Control": "no-store" } });
  }
  return NextResponse.json(data);
}
