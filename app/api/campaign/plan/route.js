import { NextResponse } from "next/server";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { planCampaignForUser, cleanOutline } from "@/lib/campaign";
import { checkFeature, limitBody } from "@/lib/gating";

// Planifie la création automatique de posts sur les créneaux du rythme
// de publication, pour la période demandée.

export const maxDuration = 300; // plusieurs appels IA séquentiels

export async function POST(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });

  const feat = await checkFeature(userId, "campaigns", "L'outil de campagne");
  if (!feat.ok) return NextResponse.json(limitBody(feat), { status: 403 });

  const { periodDays, themes, target, campaignId, outline } = await req.json();
  // "person", urn d'une page, ou "both:urn" (une version pour le profil, une pour la page)
  if (target && target !== "person" && !/^(both:)?urn:li:organization:\d+$/.test(target)) {
    return NextResponse.json({ error: "Compte de publication invalide." }, { status: 400 });
  }

  try {
    const result = await planCampaignForUser(userId, {
      periodDays: [7, 14, 30].includes(periodDays) ? periodDays : 7,
      themes,
      target: target || "person",
      campaignId,
      outline: cleanOutline(outline),
    });
    return NextResponse.json(result);
  } catch (e) {
    console.error("Erreur plan campagne:", e);
    return NextResponse.json({ error: e.message || "Échec de la planification." }, { status: 500 });
  }
}
