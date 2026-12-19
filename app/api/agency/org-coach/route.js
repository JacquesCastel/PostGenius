import { NextResponse } from "next/server";
import { requireAgency, clientScope } from "@/lib/agency";
import { can } from "@/lib/orgRoles";
import { prisma } from "@/lib/db";
import { recordAudit } from "@/lib/audit";
import { loadOrgCoach } from "@/lib/orgCoach";

// GET : « Ce qui marche chez vous » pour l'organisation. ?scope= « pages » (défaut), l'URN d'une page ou « person:ID » (une voix, dès 30 posts mesurés).
// Propriétaire et administrateurs (même droit que le tableau de bord de l'organisation).
export const dynamic = "force-dynamic";

export async function GET(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const admin = can(auth.role, "dashboard.read");
  const ag = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { coachShare: true } });
  const shared = ag?.coachShare === "team";
  if (!admin && !shared) return NextResponse.json({ error: "Réservé au propriétaire et aux administrateurs." }, { status: 403 });
  const scope = new URL(req.url).searchParams.get("scope");
  // Partagé à l'équipe : les pages seulement. Une voix n'est visible que par les administrateurs et par la personne elle-même.
  if (!admin && scope && scope !== "pages" && scope.startsWith("person:") && scope !== `person:${auth.userId}`) return NextResponse.json({ error: "Les conseils d'une voix sont réservés aux administrateurs." }, { status: 403 });
  const data = await loadOrgCoach({
    agencyId: auth.agencyId,
    clientWhere: clientScope(auth),
    restrictedUserId: auth.restricted ? auth.userId : null,
    scope: scope ? String(scope).slice(0, 200) : "pages",
  });
  if (data.error) return NextResponse.json({ error: data.error }, { status: data.status });
  return NextResponse.json({ ...data, coachShare: shared ? "team" : "admins", canShare: admin });
}

// PATCH { coachShare: "admins" | "team" } : propriétaire ou administrateur.
export async function PATCH(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!can(auth.role, "dashboard.read")) return NextResponse.json({ error: "Réservé au propriétaire et aux administrateurs." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  if (body.coachShare !== "admins" && body.coachShare !== "team") return NextResponse.json({ error: "Valeur attendue : « admins » ou « team »." }, { status: 400 });
  await prisma.agency.update({ where: { id: auth.agencyId }, data: { coachShare: body.coachShare } });
  void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "coach_share_changed", targetType: "agency", targetId: auth.agencyId, meta: { coachShare: body.coachShare } });
  return NextResponse.json({ coachShare: body.coachShare });
}
