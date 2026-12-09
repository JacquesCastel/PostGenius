import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency } from "@/lib/agency";
import { normalizeMaster, linkedTo } from "@/lib/writingProfile/index.js";

// Profil de rédaction maître de l'agence (hérité par ses espaces clients). Lecture : toute l'équipe ; écriture : propriétaire.
export async function GET(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const ag = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { writingMaster: true } });
  const clients = await prisma.user.findMany({ where: { agencyId: auth.agencyId }, select: { id: true, name: true, companyName: true, writingProfile: true } });
  const linked = clients.filter((c) => linkedTo(auth.agencyId, c.writingProfile)).length;
  const unlinked = clients.filter((c) => !linkedTo(auth.agencyId, c.writingProfile)).map((c) => ({ id: c.id, name: c.companyName || c.name }));
  return NextResponse.json({ master: ag?.writingMaster ?? null, canEdit: auth.role === "owner", clients: { total: clients.length, linked }, unlinked });
}

export async function PUT(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (auth.role !== "owner") return NextResponse.json({ error: "Seul le propriétaire de l'agence peut modifier le profil maître." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const n = normalizeMaster(body);
  if (!n.ok) return NextResponse.json({ error: `Profil maître invalide : ${n.errors.join(" ; ")}`, code: "invalid_writing_master" }, { status: 400 });
  const cur = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { writingMaster: true } });
  const master = { version: (cur?.writingMaster?.version ?? 0) + 1, profile: n.master.profile, locks: n.master.locks, updatedAt: new Date().toISOString() };
  await prisma.agency.update({ where: { id: auth.agencyId }, data: { writingMaster: master } });
  return NextResponse.json({ master });
}
