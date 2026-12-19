import { prisma } from "./db";
import { summarizeDashboard, periodOf } from "./orgDashboardCore";

// Lit les posts de l'organisation et calcule le tableau de bord. Périmètre : les comptes gérés (clients) visibles par la personne, et les comptes
// des membres (voix personnelles) ; une agence cloisonnée ne montre à un non-propriétaire que ses clients affectés et sa propre voix.
export async function loadOrgDashboard({ agencyId, clientWhere = {}, restrictedUserId = null, days, page = null, now = new Date() }) {
  const clients = await prisma.user.findMany({ where: { agencyId, ...clientWhere }, select: { id: true, name: true, email: true } });
  const members = await prisma.agencyMember.findMany({ where: { agencyId, ...(restrictedUserId ? { userId: restrictedUserId } : {}) }, select: { user: { select: { id: true, name: true, email: true } } } });
  const accounts = {};
  for (const u of [...clients, ...members.map((m) => m.user).filter(Boolean)]) accounts[u.id] = { name: u.name, email: u.email };
  const ids = Object.keys(accounts);
  if (!ids.length) return summarizeDashboard({ drafts: [], accounts, days, now, page });

  const { from } = periodOf(days, now);
  const drafts = await prisma.draft.findMany({
    where: { userId: { in: ids }, OR: [{ status: "publié", publishedAt: { gte: from } }, { status: { in: ["à valider", "erreur"] } }] },
    select: { id: true, userId: true, target: true, status: true, publishedAt: true },
    take: 20000,
  });

  const links = await prisma.linkedInAccount.findMany({ where: { userId: { in: ids } }, select: { orgUrn: true, orgName: true, orgAccounts: true } });
  const pages = {};
  for (const l of links) {
    if (l.orgUrn && l.orgName) pages[l.orgUrn] = l.orgName;
    try { const list = JSON.parse(l.orgAccounts ?? "[]"); if (Array.isArray(list)) for (const o of list) if (o?.urn && o?.name) pages[o.urn] = o.name; } catch { /* liste illisible */ }
  }
  return summarizeDashboard({ drafts, accounts, pages, days, now, page });
}
