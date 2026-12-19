import { prisma } from "@/lib/db";
import { agencyLimits } from "@/lib/agency";
import { capPages } from "@/lib/orgPagesCore";

const parse = (s) => { try { const l = JSON.parse(s ?? "[]"); return Array.isArray(l) ? l.filter((o) => o?.urn) : []; } catch { return []; } };

// Pages déjà connectées par les autres comptes de l'organisation (comptes gérés et membres)
export async function pagesOfOrg(agencyId, exceptUserId = null) {
  const [managed, members] = await Promise.all([
    prisma.user.findMany({ where: { agencyId }, select: { id: true } }),
    prisma.agencyMember.findMany({ where: { agencyId }, select: { userId: true } }),
  ]);
  const ids = [...new Set([...managed.map((u) => u.id), ...members.map((m) => m.userId)])].filter((id) => id !== exceptUserId);
  const accs = ids.length ? await prisma.linkedInAccount.findMany({ where: { userId: { in: ids } }, select: { orgAccounts: true } }) : [];
  return [...new Set(accs.flatMap((a) => parse(a.orgAccounts).map((o) => o.urn)))];
}

// Applique le plafond de l'offre aux pages renvoyées par LinkedIn pour ce compte. Compte indépendant ou offre sans plafond : tout passe.
export async function capOrgPagesFor(userId, incoming) {
  try {
    const u = await prisma.user.findUnique({ where: { id: userId }, select: { agencyId: true, agencyMembership: { select: { agencyId: true } } } });
    const agencyId = u?.agencyId ?? u?.agencyMembership?.agencyId ?? null;
    if (!agencyId) return { kept: incoming, refused: [], limit: null, used: null };
    const limits = await agencyLimits(agencyId);
    if (limits.pages == null) return { kept: incoming, refused: [], limit: null, used: null };
    const acc = await prisma.linkedInAccount.findUnique({ where: { userId }, select: { orgAccounts: true } });
    const res = capPages({ limit: limits.pages, others: await pagesOfOrg(agencyId, userId), own: parse(acc?.orgAccounts), incoming });
    return { ...res, limit: limits.pages };
  } catch (e) {
    console.error("[pages] plafond non appliqué :", e.message);
    return { kept: incoming, refused: [], limit: null, used: null };
  }
}

// « 3 pages sur 5 » pour une organisation (null si l'offre n'a pas de plafond)
export async function pagesUsage(agencyId) {
  const limits = await agencyLimits(agencyId);
  if (limits.pages == null) return null;
  const used = (await pagesOfOrg(agencyId)).length;
  return { used, limit: limits.pages };
}
