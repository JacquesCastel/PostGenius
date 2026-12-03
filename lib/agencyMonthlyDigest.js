import { prisma } from "./db";
import { buildEmail } from "./emailLayout";
import { unsubscribeUrl } from "./emailPrefs";
import { checkAccess } from "./gating";
import { sendOnce } from "./lifecycleEmails";
import { isMailerConfigured } from "./mailer";
import { loadPortfolioRows } from "./reports/portfolioData";
import { monthlyDigestContent } from "./reports/portfolio";

// Bilan mensuel envoyé à l'équipe de l'agence (propriétaire et collaborateurs) : les mêmes constats que l'écran « Suivi et rapports »,
// limités aux clients que chaque personne voit. Du 1er au 3 du mois à partir de 8 h (heure de Paris), une fois par mois et par personne.
// Rien n'est envoyé s'il n'y a aucun client. Respecte la désinscription (User.emailOptOut).
const base = () => (process.env.APP_URL || "https://vercea.app").replace(/\/$/, "");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function parisNow(now) {
  const f = Object.fromEntries(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", hour12: false, day: "2-digit", month: "2-digit", year: "numeric" }).formatToParts(now).map((p) => [p.type, p.value]));
  return { hour: Number(f.hour) % 24, day: Number(f.day), month: Number(f.month), year: Number(f.year) };
}

export function agencyMonthlyMail(user, monthLabel, rows) {
  const c = monthlyDigestContent(rows, monthLabel);
  return {
    kind: "equipe-rapport-mensuel",
    ...buildEmail({
      subject: c.subject,
      eyebrow: "Bilan du mois",
      title: `Votre bilan de ${monthLabel}`,
      preheader: c.preheader,
      paragraphs: [`Bonjour${user?.name ? ` ${esc(user.name)}` : ""},`, ...c.paragraphs],
      cta: { label: "Ouvrir « Suivi et rapports »", url: `${base()}/app?view=followup` },
      unsubscribeUrl: unsubscribeUrl(user.id),
      note: "Vous recevez ce bilan car vous faites partie d'une équipe d'agence sur Vercéa.",
    }),
  };
}

export async function runAgencyMonthlyDigest({ force = false, now = new Date() } = {}) {
  const p = parisNow(now);
  if (!force && (p.day > 3 || p.hour < 8)) return { skipped: true };
  if (!isMailerConfigured()) return { skipped: "smtp" };
  const prev = new Date(p.year, p.month - 2, 1); // le mois qui vient de s'écouler
  const year = prev.getFullYear(), month = prev.getMonth() + 1;
  const key = `${year}-${String(month).padStart(2, "0")}`;
  const monthLabel = prev.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

  const agencies = await prisma.agency.findMany({
    select: { id: true, restrictClients: true, members: { select: { role: true, user: { select: { id: true, name: true, email: true, disabled: true, emailOptOut: true } } } } },
    take: 500,
  });
  let sent = 0;
  for (const ag of agencies) {
    try {
      const people = ag.members.filter((m) => m.user && !m.user.disabled && !m.user.emailOptOut);
      if (!people.length) continue;
      const clients = await prisma.user.findMany({ where: { agencyId: ag.id }, select: { id: true, name: true, companyName: true, accessAsClient: { select: { memberId: true } } }, orderBy: { createdAt: "asc" } });
      if (!clients.length) continue;
      const rows = await loadPortfolioRows(clients, { year, month, now });
      for (const m of people) {
        const u = m.user;
        const visible = new Set(clients.filter((c) => m.role === "owner" || !ag.restrictClients || c.accessAsClient.some((a) => a.memberId === u.id)).map((c) => c.id));
        const mine = rows.filter((r) => visible.has(r.id));
        if (!mine.length) continue;
        if (!(await checkAccess(u.id)).ok) continue; // agence sans accès : pas de bilan
        if (await sendOnce(u, `agency_monthly:${key}`, agencyMonthlyMail(u, monthLabel, mine))) sent++;
      }
    } catch (e) {
      console.error(`[agency-monthly] ${ag.id} :`, e.message);
    }
  }
  return { sent };
}
