import { NextResponse } from "next/server";
import { rateLimit, clientIp } from "@/lib/ratelimit";
import { findExternalReviewer, postsForReviewer } from "@/lib/externalReview";
import { prisma } from "@/lib/db";

// Public : les posts confiés à une personne extérieure, derrière son lien privé. Rien d'autre n'est lisible : ni les autres posts, ni l'organisation.
export const dynamic = "force-dynamic";
const MESSAGES = {
  unknown: "Ce lien n'est pas valide. Demandez-en un nouveau à l'organisation qui vous l'a envoyé.",
  revoked: "Ce lien a été désactivé par l'organisation.",
  expired: "Ce lien a expiré. Demandez-en un nouveau à l'organisation qui vous l'a envoyé.",
};

export async function GET(req, { params }) {
  if (!rateLimit(`relecture:${clientIp(req)}`, { limit: 60, windowMs: 60_000 })) return NextResponse.json({ error: "Trop de requêtes. Réessayez dans une minute." }, { status: 429 });
  const { token } = await params;
  const { reviewer, state } = await findExternalReviewer(token);
  if (!reviewer) return NextResponse.json({ error: MESSAGES[state] ?? MESSAGES.unknown, code: state }, { status: state === "unknown" ? 404 : 410 });
  const items = await postsForReviewer(reviewer);
  if (!reviewer.lastUsedAt || Date.now() - reviewer.lastUsedAt.getTime() > 3600_000) prisma.externalReviewer.update({ where: { id: reviewer.id }, data: { lastUsedAt: new Date() } }).catch(() => {});
  return NextResponse.json({
    reviewer: reviewer.name,
    organisation: reviewer.agency?.name ?? null,
    expiresAt: reviewer.expiresAt,
    posts: items.map(({ draft, step, ev }) => ({
      id: draft.id, text: draft.text, imageUrl: draft.imageUrl, scheduledAt: draft.scheduledAt,
      page: draft.user.companyName || draft.user.name, onPage: draft.target !== "person",
      step: step.name, stepIndex: ev.index, stepTotal: ev.total,
    })),
  });
}
