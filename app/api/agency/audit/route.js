import { NextResponse } from "next/server";
import { requireAgency } from "@/lib/agency";
import { listAudit } from "@/lib/audit";
import { can } from "@/lib/orgRoles";
import { parseAuditFilters, auditCsv, peopleCsv, PEOPLE_COLUMNS } from "@/lib/auditKinds";
import { recordAudit, auditByPerson } from "@/lib/audit";

// GET : journal d'audit de l'organisation, du plus récent au plus ancien. Réservé au propriétaire et aux administrateurs.
// ?take= (1 à 200, 100 par défaut) ; ?before= (date ISO) pour la page suivante ; filtres ?kind= ?actor= ?target= ?from= ?to= ; ?format=csv pour l'export.
export async function GET(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!can(auth.role, "audit.read")) return NextResponse.json({ error: "Réservé au propriétaire et aux administrateurs." }, { status: 403 });
  const url = new URL(req.url);
  const filters = parseAuditFilters(url.searchParams);
  // ?view=people : compteurs par personne (mêmes filtres de période et de type), ?format=csv pour l'export
  if (url.searchParams.get("view") === "people") {
    const rows = await auditByPerson(auth.agencyId, filters);
    if (url.searchParams.get("format") === "csv") {
      void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "data_exported", targetType: "audit", meta: { vue: "par personne", lignes: rows.length } });
      const day = new Date().toISOString().slice(0, 10);
      return new NextResponse(peopleCsv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="journal-par-personne-${day}.csv"`, "Cache-Control": "no-store" } });
    }
    return NextResponse.json({ columns: PEOPLE_COLUMNS.map(({ key, label }) => ({ key, label })), rows });
  }
  if (url.searchParams.get("format") === "csv") {
    // Export : jusqu'à 5 000 lignes, mêmes filtres que l'écran. L'export lui-même est tracé.
    const events = await listAudit(auth.agencyId, { take: 5000, before: url.searchParams.get("before"), filters });
    void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "data_exported", targetType: "audit", meta: { lignes: events.length } });
    const day = new Date().toISOString().slice(0, 10);
    return new NextResponse(auditCsv(events), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="journal-audit-${day}.csv"`, "Cache-Control": "no-store" } });
  }
  const events = await listAudit(auth.agencyId, { take: Math.min(Number(url.searchParams.get("take")) || 100, 200), before: url.searchParams.get("before"), filters });
  return NextResponse.json({ events });
}
