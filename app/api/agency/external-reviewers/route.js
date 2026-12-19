import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAgency } from "@/lib/agency";
import { can } from "@/lib/orgRoles";
import { recordAudit } from "@/lib/audit";
import { newExternalToken, expiryFrom, linkState, validEmail, MAX_EXTERNAL_REVIEWERS } from "@/lib/externalReviewCore";
import { externalUrl, sendReviewerMail } from "@/lib/externalReview";

// Personnes extérieures qui valident une étape du circuit depuis un lien privé. Propriétaire et administrateurs (droit « review.configure »).
// GET : la liste (avec le lien, qu'il faut pouvoir renvoyer). POST { name, email } : ajoute et envoie le lien.
// PATCH { id, action: "resend" | "renew" } : renvoie le lien, ou le renouvelle (nouveau jeton, nouvelle échéance : l'ancien lien cesse de marcher).
// DELETE ?id= : révoque (le lien cesse de marcher aussitôt ; l'étape du circuit qui la désigne reste, à reprendre).
export const dynamic = "force-dynamic";

async function guard(req) {
  const auth = await requireAgency(req);
  if (auth.error) return { res: NextResponse.json({ error: auth.error }, { status: auth.status }) };
  if (!can(auth.role, "review.configure")) return { res: NextResponse.json({ error: "Réservé au propriétaire et aux administrateurs." }, { status: 403 }) };
  return { auth };
}

const view = (r) => ({ id: r.id, name: r.name, email: r.email, state: linkState(r), expiresAt: r.expiresAt, lastUsedAt: r.lastUsedAt, createdAt: r.createdAt, link: linkState(r) === "active" ? externalUrl(r.token) : null });

export async function GET(req) {
  const g = await guard(req);
  if (g.res) return g.res;
  const rows = await prisma.externalReviewer.findMany({ where: { agencyId: g.auth.agencyId, revokedAt: null }, orderBy: { createdAt: "asc" } });
  return NextResponse.json({ reviewers: rows.map(view) });
}

export async function POST(req) {
  const g = await guard(req);
  if (g.res) return g.res;
  const { auth } = g;
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  const email = String(body.email ?? "").trim().toLowerCase();
  if (name.length < 2) return NextResponse.json({ error: "Indiquez le nom de la personne." }, { status: 400 });
  if (!validEmail(email)) return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 400 });
  const active = await prisma.externalReviewer.count({ where: { agencyId: auth.agencyId, revokedAt: null } });
  if (active >= MAX_EXTERNAL_REVIEWERS) return NextResponse.json({ error: `Vous avez déjà ${MAX_EXTERNAL_REVIEWERS} personnes extérieures : retirez-en une avant d'en ajouter.` }, { status: 400 });
  if (await prisma.externalReviewer.findFirst({ where: { agencyId: auth.agencyId, email, revokedAt: null }, select: { id: true } })) return NextResponse.json({ error: "Cette adresse est déjà enregistrée." }, { status: 409 });
  const row = await prisma.externalReviewer.create({ data: { agencyId: auth.agencyId, name, email, token: newExternalToken(), expiresAt: expiryFrom() } });
  const ag = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { name: true } });
  void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "external_reviewer_added", targetType: "external", targetId: row.id, meta: { name, email } });
  return NextResponse.json({ reviewer: view(row), emailSent: Boolean(await sendReviewerMail({ reviewer: row, agencyName: ag?.name, count: 1 })) });
}

export async function PATCH(req) {
  const g = await guard(req);
  if (g.res) return g.res;
  const { auth } = g;
  const body = await req.json().catch(() => ({}));
  const row = await prisma.externalReviewer.findFirst({ where: { id: String(body.id ?? ""), agencyId: auth.agencyId, revokedAt: null } });
  if (!row) return NextResponse.json({ error: "Personne introuvable." }, { status: 404 });
  if (body.action !== "resend" && body.action !== "renew") return NextResponse.json({ error: "Action inconnue." }, { status: 400 });
  let cur = row;
  if (body.action === "renew") {
    cur = await prisma.externalReviewer.update({ where: { id: row.id }, data: { token: newExternalToken(), expiresAt: expiryFrom() } });
    void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "external_reviewer_renewed", targetType: "external", targetId: row.id, meta: { name: row.name } });
  }
  const ag = await prisma.agency.findUnique({ where: { id: auth.agencyId }, select: { name: true } });
  const sent = linkState(cur) === "active" ? await sendReviewerMail({ reviewer: cur, agencyName: ag?.name, count: 1 }) : false;
  return NextResponse.json({ reviewer: view(cur), emailSent: Boolean(sent) });
}

export async function DELETE(req) {
  const g = await guard(req);
  if (g.res) return g.res;
  const { auth } = g;
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const row = await prisma.externalReviewer.findFirst({ where: { id, agencyId: auth.agencyId, revokedAt: null } });
  if (!row) return NextResponse.json({ error: "Personne introuvable." }, { status: 404 });
  await prisma.externalReviewer.update({ where: { id }, data: { revokedAt: new Date() } });
  void recordAudit({ agencyId: auth.agencyId, actorId: auth.userId, kind: "external_reviewer_revoked", targetType: "external", targetId: id, meta: { name: row.name } });
  return NextResponse.json({ ok: true });
}
