// Indicateurs d'entonnoir de la phase pilote (chantier G). Calcul pur, à partir de données DÉJÀ enregistrées par l'application
// (inscription, brouillons, campagnes, jours actifs, registre de consommation IA) : aucun nouveau suivi du comportement, aucun contenu,
// aucune adresse e-mail ni nom. Chaque participant est désigné par un pseudonyme (voir `pseudo` fourni par l'appelant).
//
// Définitions (écrites ici pour qu'elles ne changent pas sans qu'on le voie) :
//  - activé              : au moins un post créé ;
//  - délai avant 1re valeur : heures entre l'inscription et le premier post créé ;
//  - validations         : posts passés à « programmé » ou « publié » (la personne a relu et validé) ;
//  - fréquence           : jours actifs / jours écoulés depuis l'inscription (jour actif = ouverture de l'application avec une session) ;
//  - rétention J7 / J14  : au moins un jour actif au moins 7 / 14 jours après l'inscription (mesurable seulement si ce délai est écoulé).
const DAY = 86400000;
const HOUR = 3600000;

const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)]; };
const round = (n, d = 2) => (n == null ? null : Math.round(n * 10 ** d) / 10 ** d);

export function computePilotMetrics({ users, drafts, campaigns, activeEvents, aiCostEur, now = Date.now(), pseudo }) {
  const byUser = (rows) => { const m = new Map(); for (const r of rows) { if (!m.has(r.userId)) m.set(r.userId, []); m.get(r.userId).push(r); } return m; };
  const D = byUser(drafts), C = byUser(campaigns), E = byUser(activeEvents);
  const rows = users.map((u) => {
    const created = new Date(u.createdAt).getTime();
    const mine = D.get(u.id) ?? [];
    const firstDraft = mine.length ? Math.min(...mine.map((d) => new Date(d.createdAt).getTime())) : null;
    const published = mine.filter((d) => d.status === "publié" && d.publishedAt).map((d) => new Date(d.publishedAt).getTime());
    const days = new Set((E.get(u.id) ?? []).map((e) => new Date(e.createdAt).toISOString().slice(0, 10)));
    const ageDays = Math.max(1, Math.floor((now - created) / DAY));
    const activeAfter = (n) => (E.get(u.id) ?? []).some((e) => new Date(e.createdAt).getTime() >= created + n * DAY);
    const mature = (n) => now >= created + n * DAY;
    return {
      participant: pseudo(u.id),
      joinedDay: new Date(created).toISOString().slice(0, 10),
      ageDays,
      emailVerified: u.emailVerifiedAt != null || !u.emailVerificationRequired,
      activated: mine.length > 0,
      hoursToFirstPost: firstDraft == null ? null : round((firstDraft - created) / HOUR, 1),
      hoursToFirstPublish: published.length ? round((Math.min(...published) - created) / HOUR, 1) : null,
      posts: mine.length,
      validations: mine.filter((d) => d.status === "programmé" || d.status === "publié").length,
      published: published.length,
      campaigns: (C.get(u.id) ?? []).length,
      activeDays: days.size,
      frequency: round(Math.min(1, days.size / ageDays), 2),
      retainedD7: mature(7) ? activeAfter(7) : null,
      retainedD14: mature(14) ? activeAfter(14) : null,
      aiCostEur: round(aiCostEur.get(u.id) ?? 0, 4),
    };
  });
  const n = rows.length;
  const rate = (f, base = rows) => (base.length ? round(base.filter(f).length / base.length, 3) : null);
  const m7 = rows.filter((r) => r.retainedD7 !== null), m14 = rows.filter((r) => r.retainedD14 !== null);
  const costs = rows.map((r) => r.aiCostEur);
  return {
    participants: n,
    cohort: {
      activationRate: rate((r) => r.activated),
      medianHoursToFirstPost: median(rows.filter((r) => r.hoursToFirstPost != null).map((r) => r.hoursToFirstPost)),
      medianHoursToFirstPublish: median(rows.filter((r) => r.hoursToFirstPublish != null).map((r) => r.hoursToFirstPublish)),
      postsPerParticipant: n ? round(rows.reduce((s, r) => s + r.posts, 0) / n, 1) : null,
      campaignsCreated: rows.reduce((s, r) => s + r.campaigns, 0),
      validationRate: rate((r) => r.validations > 0),
      medianFrequency: median(rows.map((r) => r.frequency)),
      retentionD7: { rate: rate((r) => r.retainedD7, m7), measurable: m7.length },
      retentionD14: { rate: rate((r) => r.retainedD14, m14), measurable: m14.length },
      aiCostEur: { total: round(costs.reduce((s, c) => s + c, 0), 2), median: round(median(costs), 4), p90: round(pct(costs, 90), 4) },
    },
    participantsRows: rows.sort((a, b) => a.joinedDay.localeCompare(b.joinedDay)),
    note: "Participants = comptes créés par invitation. Indicateurs calculés à partir de données déjà enregistrées ; aucun contenu, e-mail ni nom. Petite cohorte : lire les taux avec prudence.",
  };
}
