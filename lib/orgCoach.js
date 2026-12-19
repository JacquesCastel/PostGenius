import { prisma } from "./db";
import { coachOfDrafts, scopeKind, VOICE_MIN } from "./orgCoachCore";

// Lit les posts publiés des comptes de l'organisation avec leurs mesures enregistrées (aucun appel à LinkedIn, aucune IA).
// Mêmes comptes que le tableau de bord de l'organisation : comptes gérés visibles et voix des membres.
export async function loadOrgCoach({ agencyId, clientWhere = {}, restrictedUserId = null, scope = "pages", now = Date.now() }) {
  const clients = await prisma.user.findMany({ where: { agencyId, ...clientWhere }, select: { id: true, name: true, email: true } });
  const members = await prisma.agencyMember.findMany({ where: { agencyId, ...(restrictedUserId ? { userId: restrictedUserId } : {}) }, select: { user: { select: { id: true, name: true, email: true } } } });
  const accounts = {};
  for (const u of [...clients, ...members.map((m) => m.user).filter(Boolean)]) accounts[u.id] = { name: u.name, email: u.email };
  const ids = Object.keys(accounts);
  const links = await prisma.linkedInAccount.findMany({ where: { userId: { in: ids } }, select: { orgUrn: true, orgName: true, orgAccounts: true } });
  const pages = {};
  for (const l of links) {
    if (l.orgUrn && l.orgName) pages[l.orgUrn] = l.orgName;
    try { const list = JSON.parse(l.orgAccounts ?? "[]"); if (Array.isArray(list)) for (const o of list) if (o?.urn && o?.name) pages[o.urn] = o.name; } catch { /* liste illisible */ }
  }
  const choices = {
    pages: Object.entries(pages).map(([urn, name]) => ({ id: urn, label: name })).sort((a, b) => a.label.localeCompare(b.label)),
    voices: members.map((m) => m.user).filter(Boolean).map((u) => ({ id: `person:${u.id}`, label: u.name || u.email })).sort((a, b) => a.label.localeCompare(b.label)),
    voiceMin: VOICE_MIN,
  };
  // Une voix ou une page hors du périmètre de la personne n'est jamais analysée
  const kind = scopeKind(scope);
  if (kind === "voice" && !accounts[String(scope).slice("person:".length)]) return { error: "Voix introuvable.", status: 404 };
  if (kind === "page" && !pages[scope]) return { error: "Page introuvable.", status: 404 };
  const drafts = ids.length ? await prisma.draft.findMany({
    where: { userId: { in: ids }, status: "publié", publishedAt: { not: null } },
    orderBy: { publishedAt: "desc" },
    take: 2000,
    select: { id: true, userId: true, target: true, publishedAt: true, text: true, type: true, imageUrl: true, videoUrl: true, youtubeUrl: true, mood: true, contextId: true, performance: { select: { offsetHours: true, capturedAt: true, impressions: true, likes: true, comments: true, shares: true } } },
  }) : [];
  return { ...coachOfDrafts(drafts, { scope, now }), choices };
}
