import { NextResponse } from "next/server";
import { withFreeNotes } from "@/lib/writingProfile/index.js";
import { prisma } from "@/lib/db";
import { requireAgency, ownClient } from "@/lib/agency";

// DELETE /api/agency/clients/[id] — supprime un client et toutes ses données
export async function DELETE(req, { params }) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id: clientId } = await params;

  // Vérifie que ce client appartient bien à cette agence
  const client = await ownClient(auth, clientId);
  if (!client) {
    return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
  }

  // Cascade via Prisma (onDelete: Cascade sur toutes les relations User)
  await prisma.user.delete({ where: { id: clientId } });
  return NextResponse.json({ ok: true });
}

// PATCH /api/agency/clients/[id] — met à jour le profil client
export async function PATCH(req, { params }) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id: clientId } = await params;
  const client = await ownClient(auth, clientId);
  if (!client) {
    return NextResponse.json({ error: "Client introuvable" }, { status: 404 });
  }

  const body = await req.json();
  const allowed = ["name", "companyName", "headline", "expertise", "themes", "tone",
    "styleNotes", "website", "businessDescription", "targetAudience"];
  const data = {};
  for (const k of allowed) if (body[k] !== undefined) data[k] = body[k];
  // Notes libres : le bloc compilé du profil de rédaction du client est préservé (jamais écrasé par ce champ).
  if (data.styleNotes !== undefined) {
    try {
      const cur = await prisma.user.findUnique({ where: { id: clientId }, select: { styleNotes: true, writingProfile: true } });
      Object.assign(data, withFreeNotes(cur, data.styleNotes));
    } catch (e) {
      return NextResponse.json({ error: `Profil de rédaction invalide : ${e.message}` }, { status: 400 });
    }
  }
  // Profil personnel à gérer pour ce client (en plus de sa page entreprise) : un simple booléen
  if (typeof body.personalProfile === "boolean") data.personalProfile = body.personalProfile;

  const updated = await prisma.user.update({ where: { id: clientId }, data, select: { id: true, name: true, companyName: true, personalProfile: true } });
  return NextResponse.json({ client: updated });
}
