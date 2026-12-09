import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { POST as engine } from "../generate/route.js";
import { applyRulesToGeneration } from "@/lib/generationRules.js";

// Enveloppe du moteur éditorial : /api/generate est réécrit vers cette route (next.config.mjs). Le moteur (gelé) s'exécute tel quel,
// puis les règles de rédaction de la personne (profil de rédaction avancé) sont appliquées au texte produit.
// Sans profil enregistré, la réponse du moteur est renvoyée telle quelle (même objet Response).
// Cette route n'est pas appelable directement : le middleware (session, limites, registre de consommation) n'a vu que /api/generate.
export async function POST(req) {
  if (req.headers.get("x-vercea-route") !== "/api/generate") return NextResponse.json({ error: "Introuvable." }, { status: 404 });
  const res = await engine(req);
  if (!res?.ok) return res;
  try {
    const userId = await getUserId(req);
    if (!userId) return res;
    const u = await prisma.user.findUnique({ where: { id: userId }, select: { writingProfile: true } });
    if (!u?.writingProfile) return res;
    const body = await res.clone().json();
    const { body: fixed, report } = applyRulesToGeneration(body, u.writingProfile);
    if (!report) return res;
    return NextResponse.json(fixed, { status: res.status });
  } catch (e) {
    // Jamais de génération perdue à cause des garanties : en cas d'erreur, le texte du moteur est livré.
    console.error("Règles de rédaction non appliquées:", e);
    return res;
  }
}
