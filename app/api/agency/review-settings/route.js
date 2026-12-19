import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency } from "@/lib/agency";
import { can } from "@/lib/orgRoles";
import { recordAudit } from "@/lib/audit";

// GET : la règle « aucun post ne part sans validation » (tous les membres la voient). PATCH { required: boolean } : propriétaire ou administrateur.
export async function GET(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const ag = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { requireInternalReview: true } });
  return NextResponse.json({ required: Boolean(ag?.requireInternalReview), canConfigure: can(auth.role, "review.configure") });
}

export async function PATCH(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!can(auth.role, "review.configure")) return NextResponse.json({ error: "Réservé au propriétaire et aux administrateurs." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  if (typeof body.required !== "boolean") return NextResponse.json({ error: "Valeur attendue : required (vrai ou faux)." }, { status: 400 });
  const before = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { requireInternalReview: true } });
  if (Boolean(before?.requireInternalReview) !== body.required) {
    await prisma.agency.update({ where: { id: auth.agencyId }, data: { requireInternalReview: body.required } });
    void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "review_rule_changed", targetType: "agency", targetId: auth.agencyId, meta: { required: body.required } });
  }
  return NextResponse.json({ required: body.required });
}
