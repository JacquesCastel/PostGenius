import { prisma } from "./db";
import { summarizeDashboard, periodOf, pickLatestMeasure, stepCounts } from "./orgDashboardCore";
import { reviewRuleOfAgency } from "./internalReview";

// Lit les posts de l'organisation et calcule le tableau de bord. Périmètre : les comptes gérés (clients) visibles par la personne, et les comptes
// des membres (voix personnelles) ; une agence cloisonnée ne montre à un non-propriétaire que ses clients affectés et sa propre voix.
export async function loadOrgDashboard({ agencyId, clientWhere = {}, restrictedUserId = null, days, page = null, now = new Date(), range = null }) {
  const clients = await prisma.user.findMany({ where: { agencyId, ...clientWhere }, select: { id: true, name: true, email: true } });
  const members = await prisma.agencyMember.findMany({ where: { agencyId, ...(restrictedUserId ? { userId: restrictedUserId } : {}) }, select: { user: { select: { id: true, name: true, email: true } } } });
  const accounts = {};
  for (const u of [...clients, ...members.map((m) => m.user).filter(Boolean)]) accounts[u.id] = { name: u.name, email: u.email };
  const ids = Object.keys(accounts);
  if (!ids.length) return summarizeDashboard({ drafts: [], accounts, days, now, page, range });

  const { from } = range ?? periodOf(days, now);
  const drafts = await prisma.draft.findMany({
    where: {
      userId: { in: ids },
      OR: [
        { status: "publié", publishedAt: { gte: from } },
        { status: { in: ["à valider", "erreur", "brouillon"] } },
        { status: "programmé", reviewState: "approved" }, // validés, en attente de publication
        { reviewState: "approved", reviewedAt: { gte: from }, reviewRequestedAt: { not: null } }, // validés dans la période (délai de validation)
      ],
    },
    select: { id: true, userId: true, target: true, status: true, publishedAt: true, reviewState: true, reviewedAt: true, reviewRequestedAt: true, text: true, reviewFlow: true },
    take: 20000,
  });

  const links = await prisma.linkedInAccount.findMany({ where: { userId: { in: ids } }, select: { orgUrn: true, orgName: true, orgAccounts: true } });
  const pages = {};
  for (const l of links) {
    if (l.orgUrn && l.orgName) pages[l.orgUrn] = l.orgName;
    try { const list = JSON.parse(l.orgAccounts ?? "[]"); if (Array.isArray(list)) for (const o of list) if (o?.urn && o?.name) pages[o.urn] = o.name; } catch { /* liste illisible */ }
  }

  // Mesures LinkedIn des posts publiés dans la période (par paquets : une liste d'identifiants trop longue ferait échouer la requête)
  const publishedIds = drafts.filter((d) => d.status === "publié").map((d) => d.id);
  const measures = [];
  for (let i = 0; i < publishedIds.length; i += 1000) {
    measures.push(...(await prisma.postPerformance.findMany({ where: { draftId: { in: publishedIds.slice(i, i + 1000) } }, select: { draftId: true, offsetHours: true, impressions: true, likes: true, comments: true, shares: true } })));
  }
  const out = summarizeDashboard({ drafts, accounts, pages, perf: pickLatestMeasure(measures), days, now, page, range });
  // Étape qui retient les posts en attente (circuit configuré de l'organisation, sinon une seule étape)
  const rule = await reviewRuleOfAgency(agencyId).catch(() => null);
  const inReview = drafts.filter((d) => d.status === "à valider" && (!page || (page.startsWith("urn:") ? d.target === page : `person:${d.userId}` === page)));
  return { ...out, steps: stepCounts(inReview, rule?.workflow ?? null, now) };
}
