import { prisma } from "./db";
import { isAdminUser } from "./admin";
import { buildEmail } from "./emailLayout";
import { unsubscribeUrl } from "./emailPrefs";
import { checkAccess } from "./gating";
import { sendOnce } from "./lifecycleEmails";
import { isMailerConfigured } from "./mailer";
import { getMonthlyReport } from "./reports/monthly";

// Bilan mensuel de chaque utilisateur (pages personnelles et entreprise) : mêmes chiffres et même lecture comparée que le rapport d'agence.
// Les membres d'agence reçoivent le bilan d'équipe (agencyMonthlyDigest) ; les clients d'agence, le rapport de leur agence.
// Du 1er au 3 du mois dès 8 h (Paris), une fois par mois ; rien si aucun post n'a été publié ce mois-là.
const base = () => (process.env.APP_URL || "https://vercea.app").replace(/\/$/, "");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const n = (x) => Number(x ?? 0).toLocaleString("fr-FR");
const plural = (k, one, many) => `${k} ${k > 1 ? many : one}`;

function parisNow(now) {
  const f = Object.fromEntries(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", hour12: false, day: "2-digit", month: "2-digit", year: "numeric" }).formatToParts(now).map((p) => [p.type, p.value]));
  return { hour: Number(f.hour) % 24, day: Number(f.day), month: Number(f.month), year: Number(f.year) };
}

export function personalMonthlyMail(user, monthLabel, report) {
  const rate = report.avgEngagementRate;
  const figures = [
    `Posts publiés${report.networks?.length ? " sur LinkedIn" : ""} : <strong>${report.postsPublished}</strong>`,
    ...(report.postsWithStats ? [`Impressions : <strong>${n(report.totalImpressions)}</strong>`, `Interactions : <strong>${n(report.totalEngagements)}</strong>`] : []),
    ...(rate != null ? [`Taux d'engagement moyen : <strong>${(rate * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %</strong>`] : []),
  ];
  const brief = report.insights?.headlines?.length ? [`<strong>Ce mois-ci en bref :</strong><br>${report.insights.headlines.map((h) => `• ${esc(h)}`).join("<br>")}`] : [];
  const top = report.topPosts?.length
    ? [`<strong>Vos meilleurs posts :</strong><br>${report.topPosts.map((p) => `• « ${esc(String(p.excerpt ?? "").slice(0, 80))} » : ${n(p.impressions)} impressions`).join("<br>")}`]
    : [];
  return {
    kind: "rapport-mensuel",
    ...buildEmail({
      subject: `Votre bilan LinkedIn de ${monthLabel}`,
      eyebrow: "Bilan du mois",
      title: `Votre bilan de ${monthLabel}`,
      preheader: `${plural(report.postsPublished + (report.networks ?? []).reduce((s, n) => s + n.posts, 0), "post publié", "posts publiés")} en ${monthLabel}.`,
      paragraphs: [`Bonjour${user?.name ? ` ${esc(String(user.name).split(" ")[0])}` : ""},`, figures.join("<br>"), ...brief, ...top],
      cta: { label: "Voir mes résultats", url: `${base()}/app?view=stats` },
      unsubscribeUrl: unsubscribeUrl(user.id),
      note: "Vous recevez ce bilan chaque mois. Vous pouvez vous désinscrire en un clic.",
    }),
  };
}

export async function runPersonalMonthlyReports({ force = false, now = new Date() } = {}) {
  const p = parisNow(now);
  if (!force && (p.day > 3 || p.hour < 8)) return { skipped: true };
  if (!isMailerConfigured()) return { skipped: "smtp" };
  const prev = new Date(p.year, p.month - 2, 1);
  const year = prev.getFullYear(), month = prev.getMonth() + 1;
  const key = `${year}-${String(month).padStart(2, "0")}`;
  const monthLabel = prev.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  const users = await prisma.user.findMany({
    where: { disabled: false, agencyId: null, emailOptOut: false, agencyMembership: null },
    select: { id: true, email: true, name: true, role: true },
    take: 3000,
  });
  let sent = 0;
  for (const u of users) {
    if (isAdminUser(u)) continue;
    try {
      const report = await getMonthlyReport(u.id, { year, month });
      if (!report.postsPublished && !report.networks?.length) continue; // rien publié nulle part ce mois-là : pas de bilan
      if (!(await checkAccess(u.id)).ok) continue;
      if (await sendOnce(u, `personal_monthly:${key}`, personalMonthlyMail(u, monthLabel, report))) sent++;
    } catch (e) {
      console.error(`[personal-monthly] ${u.id} :`, e.message);
    }
  }
  return { sent };
}
