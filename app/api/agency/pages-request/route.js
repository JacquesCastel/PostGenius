import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency } from "@/lib/agency";
import { rateLimit } from "@/lib/ratelimit";
import { sendMail } from "@/lib/mailer";
import { CONTACT_EMAIL } from "@/lib/contact";

// Demande de pages supplémentaires, envoyée depuis le back office (offre Entreprise). L'identité vient de la session : rien à ressaisir.
// Elle arrive dans la boîte de contact comme un message ordinaire ; aucune donnée n'est ajoutée au schéma.
export async function POST(req) {
  const auth = await requireAgency(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!rateLimit(`pages-request:${auth.userId}`, { limit: 3, windowMs: 600_000 })) {
    return NextResponse.json({ error: "Trop d'envois. Réessayez plus tard." }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const wanted = Math.round(Number(body.wanted));
  if (!Number.isFinite(wanted) || wanted < 1 || wanted > 500) {
    return NextResponse.json({ error: "Indiquez le nombre de pages souhaitées (1 à 500)." }, { status: 400 });
  }
  const note = String(body.note ?? "").trim().slice(0, 2000);
  const [user, agency, pages] = await Promise.all([
    prisma.user.findUnique({ where: { id: auth.userId }, select: { name: true, email: true } }),
    prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { name: true } }),
    prisma.user.count({ where: { agencyId: auth.agencyId } }),
  ]);
  if (!user?.email) return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
  const one = (v) => String(v ?? "").replace(/[\r\n]+/g, " ").trim();
  const message = `Organisation : ${one(agency?.name) || "—"}\nPages actuelles : ${pages}\nPages souhaitées au total : ${wanted}\n${note ? `\nPrécisions :\n${note}` : ""}`;
  const data = { name: one(user.name || user.email).slice(0, 120), email: user.email.toLowerCase().slice(0, 200), subject: "Demande de pages supplémentaires (offre Entreprise)", message };
  await prisma.contactMessage.create({ data });
  try {
    await sendMail({ kind: "contact", to: CONTACT_EMAIL, replyTo: data.email, subject: `[Contact] ${data.subject}`, text: `Nom : ${data.name}\nE-mail : ${data.email}\n\n${message}\n\n---\nDemande envoyée depuis l'application. Répondre à ce message écrit à ${data.email}.` });
  } catch (e) {
    console.error("[pages-request] envoi échoué :", e.message);
  }
  return NextResponse.json({ ok: true });
}
