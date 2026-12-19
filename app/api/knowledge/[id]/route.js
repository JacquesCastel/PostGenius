import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { MAX_PINNED } from "@/lib/knowledgeText";
import { resolveSourceTargets } from "@/lib/contexts";
import { resolveMomentScope } from "@/lib/moments";
import { audiencesForRequest } from "@/lib/knowledgeAudience";

// Renommer, épingler (« toujours utiliser ») ou supprimer une source de la base de connaissances.

export async function PATCH(req, { params }) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { id } = await params;
  const audiences = await audiencesForRequest(req); // organisation : on ne modifie que les sources auxquelles on a droit
  const audienceWhere = audiences ? { audience: { in: audiences } } : {};
  const body = await req.json().catch(() => ({}));
  const data = {};
  if (typeof body.title === "string") {
    const t = body.title.trim().slice(0, 120);
    if (!t) return NextResponse.json({ error: "Le titre ne peut pas être vide." }, { status: 400 });
    data.title = t;
  }
  if (typeof body.pinned === "boolean") {
    if (body.pinned) {
      const n = await prisma.knowledgeSource.count({ where: { userId, pinned: true, NOT: { id } } });
      if (n >= MAX_PINNED) return NextResponse.json({ error: `Vous pouvez épingler ${MAX_PINNED} sources au plus.` }, { status: 400 });
    }
    data.pinned = body.pinned;
  }
  let newLinks = null;
  if (body.contextId !== undefined || body.shared !== undefined || body.contextIds !== undefined || typeof body.momentId === "string") {
    try {
      const scope = await resolveMomentScope(userId, body, await resolveSourceTargets(userId, body));
      data.contextId = scope.shared ? null : scope.contextId;
      data.shared = scope.shared;
      data.momentId = scope.momentId; // déplacer une source hors de son temps fort la remet dans la thématique
      if (body.contextIds !== undefined || scope.shared || scope.momentId) newLinks = scope.shared || scope.momentId ? [] : scope.links;
    } catch (e) {
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
  }
  if (!Object.keys(data).length) return NextResponse.json({ error: "Rien à modifier." }, { status: 400 });
  const { count } = await prisma.knowledgeSource.updateMany({ where: { id, userId, ...audienceWhere }, data });
  if (count === 0) return NextResponse.json({ error: "Source introuvable." }, { status: 404 });
  // Thématiques supplémentaires : la liste envoyée remplace l'ancienne (la thématique d'origine n'en fait pas partie)
  if (newLinks) {
    await prisma.knowledgeSourceLink.deleteMany({ where: { sourceId: id } });
    if (newLinks.length) await prisma.knowledgeSourceLink.createMany({ data: [...new Set(newLinks)].map((contextKey) => ({ sourceId: id, contextKey })), skipDuplicates: true });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req, { params }) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  const { id } = await params;
  const audiences = await audiencesForRequest(req);
  const { count } = await prisma.knowledgeSource.deleteMany({ where: { id, userId, ...(audiences ? { audience: { in: audiences } } : {}) } });
  if (count === 0) return NextResponse.json({ error: "Source introuvable." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
