import { attributionLabel } from "./attribution.js";

// Visites et inscriptions par lien suivi (utm_source / utm_campaign). PUR : testé sans base.
// visits : [{ day, path, visitor, utmSource, utmCampaign }] — seulement les visites dont l'adresse portait une origine.
// users : [{ signupSource, signupCampaign, subscriptionStatus }] — comptes créés sur la même période.
// « Visiteur » = empreinte du jour : un même visiteur revenu un autre jour compte deux fois (aucun suivi d'un jour à l'autre).
export function summarizeCampaigns(visits, users) {
  const rows = new Map();
  const row = (label, source, campaign) => {
    if (!rows.has(label)) rows.set(label, { label, source, campaign, views: 0, visitors: new Set(), pages: {}, lastDay: null, signups: 0, paying: 0 });
    return rows.get(label);
  };
  for (const v of visits) {
    const label = attributionLabel(v.utmSource, v.utmCampaign);
    if (!label) continue;
    const r = row(label, v.utmSource, v.utmCampaign ?? null);
    r.views++;
    r.visitors.add(`${v.day}:${v.visitor}`);
    r.pages[v.path] = (r.pages[v.path] ?? 0) + 1;
    if (!r.lastDay || v.day > r.lastDay) r.lastDay = v.day;
  }
  let signupsWithoutOrigin = 0;
  for (const u of users) {
    const label = attributionLabel(u.signupSource, u.signupCampaign);
    if (!label) { signupsWithoutOrigin++; continue; }
    const r = row(label, u.signupSource, u.signupCampaign ?? null);
    r.signups++;
    if (u.subscriptionStatus === "active") r.paying++;
  }
  const list = [...rows.values()].map((r) => {
    const visitors = r.visitors.size;
    const top = Object.entries(r.pages).sort((a, b) => b[1] - a[1])[0];
    return {
      label: r.label, source: r.source, campaign: r.campaign, views: r.views, visitors,
      topPage: top ? top[0] : null, lastDay: r.lastDay, signups: r.signups, paying: r.paying,
      // Part des visiteurs qui se sont inscrits : indicatif (les deux mesures ne sont pas reliées entre elles)
      signupRate: visitors > 0 && r.signups > 0 ? Math.round((r.signups / visitors) * 100) : null,
    };
  });
  list.sort((a, b) => b.visitors - a.visitors || b.signups - a.signups || a.label.localeCompare(b.label));
  return { rows: list, signupsWithoutOrigin };
}
