import { NextResponse } from "next/server";
import { requireAgency, clientScope } from "@/lib/agency";
import { can } from "@/lib/orgRoles";
import { loadOrgCoach } from "@/lib/orgCoach";

// GET : « Ce qui marche chez vous » pour l'organisation. ?scope= « pages » (défaut), l'URN d'une page ou « person:ID » (une voix, dès 30 posts mesurés).
// Propriétaire et administrateurs (même droit que le tableau de bord de l'organisation).
export const dynamic = "force-dynamic";

export async function GET(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!can(auth.role, "dashboard.read")) return NextResponse.json({ error: "Réservé au propriétaire et aux administrateurs." }, { status: 403 });
  const scope = new URL(req.url).searchParams.get("scope");
  const data = await loadOrgCoach({
    agencyId: auth.agencyId,
    clientWhere: clientScope(auth),
    restrictedUserId: auth.restricted ? auth.userId : null,
    scope: scope ? String(scope).slice(0, 200) : "pages",
  });
  if (data.error) return NextResponse.json({ error: data.error }, { status: data.status });
  return NextResponse.json(data);
}
