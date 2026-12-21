import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency } from "@/lib/agency";
import { can } from "@/lib/orgRoles";
import { recordAudit } from "@/lib/audit";
import { cleanSetting } from "@/lib/orgSettingsCore";

// Paramètres de l'organisation : nom, raison sociale, site, SIRET, TVA intracommunautaire, e-mail et adresse de facturation.
// GET : tous les membres. PATCH : propriétaire ou administrateur. Informatif : rien n'est transmis à Stripe.
const FIELDS = ["name", "legalName", "website", "siret", "vatNumber", "billingEmail", "billingAddress"];
const SELECT = { ...Object.fromEntries(FIELDS.map((k) => [k, true])), logoUrl: true };

export async function GET(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const ag = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: SELECT });
  return NextResponse.json({ settings: ag ?? {}, canEdit: can(auth.role, "security.manage") });
}

export async function PATCH(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!can(auth.role, "security.manage")) return NextResponse.json({ error: "Réservé au propriétaire et aux administrateurs." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const data = {};
  for (const k of FIELDS) {
    if (!(k in body)) continue;
    const r = cleanSetting(k, body[k]);
    if (r.error) return NextResponse.json({ error: r.error, field: k }, { status: 400 });
    data[k] = r.value;
  }
  if (!Object.keys(data).length) return NextResponse.json({ error: "Aucun réglage à enregistrer." }, { status: 400 });
  const before = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: SELECT });
  const settings = await prisma.agency.update({ where: { id: auth.agencyId }, data, select: SELECT });
  const changed = Object.keys(data).filter((k) => (before?.[k] ?? null) !== (settings[k] ?? null));
  if (changed.length) void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "org_settings_changed", targetType: "agency", targetId: auth.agencyId, meta: { fields: changed } });
  return NextResponse.json({ settings });
}
