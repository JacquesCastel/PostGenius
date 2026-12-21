import { NextResponse } from "next/server";
import { requireAgency, ownClient } from "@/lib/agency";

// GET /api/agency/clients/[id]/writing-profile — réglages d'écriture d'une page de la même organisation, pour les reprendre
// dans une autre page (lecture seule ; l'enregistrement passe par /api/profile, qui applique les verrous éventuels).
export async function GET(req, { params }) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const { id } = await params;
  const page = await ownClient(auth, id, { id: true, name: true, companyName: true, writingProfile: true, postLanguage: true, tone: true });
  if (!page) return NextResponse.json({ error: "Page introuvable." }, { status: 404 });
  return NextResponse.json({
    name: page.companyName || page.name,
    writingProfile: page.writingProfile ?? null,
    postLanguage: page.postLanguage,
    tone: page.tone ?? null,
  });
}
