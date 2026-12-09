import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency } from "@/lib/agency";
import { reconcileRemarks } from "@/lib/remarkRules";
import { asMaster, planPropagation, withWritingProfile } from "@/lib/writingProfile/index.js";

// Propage le profil maître vers les clients liés (mise à jour) et, sur demande explicite, rattache des clients non liés (adoption).
// dryRun: true → aucun écrit, renvoie seulement ce qui changerait. Propriétaire uniquement.
export async function POST(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (auth.role !== "owner") return NextResponse.json({ error: "Seul le propriétaire de l'agence peut propager le profil maître." }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const adoptIds = Array.isArray(body.adopt) ? body.adopt.filter((x) => typeof x === "string").slice(0, 100) : [];
  const dryRun = body.dryRun !== false; // aucune écriture sans demande explicite

  const ag = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { writingMaster: true } });
  if (!ag?.writingMaster) return NextResponse.json({ error: "Aucun profil maître enregistré." }, { status: 400 });
  const master = asMaster(auth.agencyId, ag.writingMaster);

  const clients = await prisma.user.findMany({ where: { agencyId: auth.agencyId }, select: { id: true, name: true, companyName: true, styleNotes: true, writingProfile: true } });
  const named = clients.map((c) => ({ ...c, name: c.companyName || c.name }));
  const plan = planPropagation(master, named, adoptIds);

  if (!dryRun) {
    const byId = new Map(named.map((c) => [c.id, c]));
    for (const item of plan.filter((i) => i.changed)) {
      const cur = byId.get(item.id);
      const data = withWritingProfile(cur, item.profile); // recompile styleNotes en gardant les notes libres du client
      await prisma.user.update({ where: { id: item.id }, data });
      try { await reconcileRemarks(item.id, { profile: data.writingProfile ?? null }); } catch (e) { console.error("Réconciliation des remarques:", e); }
    }
  }
  return NextResponse.json({
    dryRun,
    version: master.version,
    results: plan.map(({ id, name, kind, applied, kept, changed }) => ({ id, name, kind, applied, kept, changed })),
  });
}
