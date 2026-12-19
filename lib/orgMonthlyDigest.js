import { prisma } from "./db";
import { buildEmail } from "./emailLayout";
import { unsubscribeUrl } from "./emailPrefs";
import { checkAccess } from "./gating";
import { sendOnce } from "./lifecycleEmails";
import { isMailerConfigured } from "./mailer";
import { loadOrgDashboard } from "./orgDashboard";
import { can } from "./orgRoles";
import { parisNow, previousMonth, orgDigestContent, esc } from "./orgDigestCore";

// Bilan mensuel de l'organisation, pour le propriétaire et les administrateurs (ceux qui voient l'écran « Résultats »). Du 1er au 3 du mois dès 8 h
// (Paris), une fois par mois et par personne. Même règle de confiance que l'écran : aucun chiffre de LinkedIn sans son nombre de posts mesurés,
// aucune tendance sous 8 posts mesurés. Rien n'est envoyé s'il n'y a eu aucun post ce mois-ci.
const base = () => (process.env.APP_URL || "https://vercea.app").replace(/\/$/, "");
export function orgMonthlyMail(user, monthLabel, data) {
  const c = orgDigestContent(data, monthLabel);
  return {
    kind: "bilan-organisation",
    ...buildEmail({
      subject: c.subject,
      eyebrow: "Bilan de l'organisation",
      title: `Les résultats de ${monthLabel}`,
      preheader: c.preheader,
      paragraphs: [`Bonjour${user?.name ? ` ${esc(user.name)}` : ""},`, ...c.paragraphs],
      cta: { label: "Ouvrir « Résultats »", url: `${base()}/app?view=results` },
      unsubscribeUrl: unsubscribeUrl(user.id),
      note: "Vous recevez ce bilan en tant que propriétaire ou administrateur de l'organisation sur Vercéa.",
    }),
  };
}

export async function runOrgMonthlyDigest({ force = false, now = new Date() } = {}) {
  const p = parisNow(now);
  if (!force && (p.day > 3 || p.hour < 8)) return { skipped: true };
  if (!isMailerConfigured()) return { skipped: "smtp" };
  const { key, from, to } = previousMonth(now);
  const monthLabel = from.toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

  const agencies = await prisma.agency.findMany({
    select: { id: true, restrictClients: true, members: { select: { role: true, user: { select: { id: true, name: true, email: true, disabled: true, emailOptOut: true } } } } },
    take: 500,
  });
  let sent = 0;
  for (const ag of agencies) {
    try {
      const people = ag.members.filter((m) => m.user && !m.user.disabled && !m.user.emailOptOut && can(m.role, "dashboard.read"));
      for (const m of people) {
        const u = m.user;
        if (!(await checkAccess(u.id)).ok) continue;
        // Mêmes limites que l'écran : une agence cloisonnée ne montre à un non-propriétaire que ses clients affectés et sa propre voix
        const restricted = Boolean(ag.restrictClients) && m.role !== "owner";
        const data = await loadOrgDashboard({ agencyId: ag.id, clientWhere: restricted ? { accessAsClient: { some: { memberId: u.id } } } : {}, restrictedUserId: restricted ? u.id : null, range: { from, to }, now });
        if (data.totals.published === 0 && data.totals.pending === 0) continue; // aucun post ce mois-ci : pas de bilan vide
        if (await sendOnce(u, `org_monthly:${key}`, orgMonthlyMail(u, monthLabel, data))) sent++;
      }
    } catch (e) {
      console.error(`[org-monthly] ${ag.id} :`, e.message);
    }
  }
  return { sent };
}
