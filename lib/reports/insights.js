// Lecture comparée du rapport mensuel d'un client d'agence : évolution face au mois précédent, meilleurs créneaux, performance par pilier.
// PUR (aucun accès base) : testable, et utilisable côté serveur comme côté client. Ne prédit rien : il compare des mesures déjà collectées.

const TZ = "Europe/Paris";
const DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const BANDS = [
  { id: "matin", label: "le matin (6 h à 11 h)", from: 6, to: 11 },
  { id: "midi", label: "à midi (11 h à 14 h)", from: 11, to: 14 },
  { id: "apres-midi", label: "l'après-midi (14 h à 18 h)", from: 14, to: 18 },
  { id: "soir", label: "en soirée (18 h à 22 h)", from: 18, to: 22 },
];

// Variation relative ; null si la base de comparaison est absente ou nulle
export function change(current, previous) {
  if (current == null || previous == null || previous === 0) return null;
  return (current - previous) / previous;
}

// Indicateurs du mois courant face au mois précédent
export function compareMonths(cur, prev) {
  const pick = (k) => ({ value: cur[k] ?? null, previous: prev?.[k] ?? null, change: change(cur[k], prev?.[k]) });
  return {
    hasPrevious: Boolean(prev && (prev.postsPublished > 0 || prev.totalImpressions > 0)),
    postsPublished: pick("postsPublished"),
    totalImpressions: pick("totalImpressions"),
    totalEngagements: pick("totalEngagements"),
    avgEngagementRate: { ...pick("avgEngagementRate"), diffPoints: cur.avgEngagementRate != null && prev?.avgEngagementRate != null ? (cur.avgEngagementRate - prev.avgEngagementRate) * 100 : null },
  };
}

const partsParis = (date) => {
  const f = new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, weekday: "long", hour: "numeric", hourCycle: "h23" }).formatToParts(new Date(date));
  const day = DAYS.indexOf(f.find((p) => p.type === "weekday").value.toLowerCase());
  const hour = Number(f.find((p) => p.type === "hour").value);
  return { day, hour };
};

const rateOfGroup = (g) => (g.impressions ? g.engagements / g.impressions : null);

// Meilleur jour et meilleure tranche horaire, d'après les posts mesurés. Masqué tant que l'échantillon est trop petit pour ne pas conclure sur du bruit.
// posts : [{ publishedAt, impressions, engagements }]
export function bestSlots(posts, { minPosts = 6, minPerGroup = 2 } = {}) {
  const measured = (posts ?? []).filter((p) => p.publishedAt && p.impressions > 0 && p.engagements != null);
  if (measured.length < minPosts) return { sample: measured.length, day: null, band: null };
  const days = new Map(); const bands = new Map();
  for (const p of measured) {
    const { day, hour } = partsParis(p.publishedAt);
    const add = (m, key) => { const g = m.get(key) ?? { n: 0, impressions: 0, engagements: 0 }; g.n++; g.impressions += p.impressions; g.engagements += p.engagements; m.set(key, g); };
    add(days, day);
    const band = BANDS.find((b) => hour >= b.from && hour < b.to);
    if (band) add(bands, band.id);
  }
  const best = (m) => [...m.entries()].filter(([, g]) => g.n >= minPerGroup).map(([k, g]) => ({ key: k, n: g.n, rate: rateOfGroup(g) })).filter((x) => x.rate != null).sort((a, b) => b.rate - a.rate)[0] ?? null;
  const d = best(days), b = best(bands);
  return {
    sample: measured.length,
    day: d ? { label: DAYS[d.key], posts: d.n, rate: d.rate } : null,
    band: b ? { label: BANDS.find((x) => x.id === b.key).label, posts: b.n, rate: b.rate } : null,
  };
}

// Performance par pilier éditorial : posts mesurés regroupés par pilier, du plus au moins engageant
// posts : [{ pillar, impressions, engagements }]
export function byPillar(posts) {
  const m = new Map();
  for (const p of posts ?? []) {
    if (!p.pillar || !(p.impressions > 0) || p.engagements == null) continue;
    const g = m.get(p.pillar) ?? { name: p.pillar, posts: 0, impressions: 0, engagements: 0 };
    g.posts++; g.impressions += p.impressions; g.engagements += p.engagements; m.set(p.pillar, g);
  }
  return [...m.values()].map((g) => ({ name: g.name, posts: g.posts, impressions: g.impressions, rate: rateOfGroup(g) })).sort((a, b) => b.rate - a.rate);
}

const pctFr = (x) => `${x > 0 ? "+" : ""}${Math.round(x * 100)} %`;

// Phrases de synthèse prêtes à lire par le client : uniquement des constats chiffrés, aucun conseil inventé
export function headlines(cmp, { monthName = null, slots = null, pillars = [] } = {}) {
  const out = [];
  const vs = monthName ? `à ${monthName}` : "au mois précédent";
  const en = monthName ? `en ${monthName}` : "le mois précédent";
  if (cmp?.hasPrevious) {
    const imp = cmp.totalImpressions;
    if (imp.change != null && Math.abs(imp.change) >= 0.05) out.push(`Impressions ${pctFr(imp.change)} par rapport ${vs}.`);
    const er = cmp.avgEngagementRate;
    if (er.diffPoints != null && Math.abs(er.diffPoints) >= 0.2) out.push(`Engagement moyen ${er.diffPoints > 0 ? "en hausse" : "en baisse"} de ${Math.abs(er.diffPoints).toFixed(1).replace(".", ",")} point${Math.abs(er.diffPoints) >= 2 ? "s" : ""}.`);
    const pp = cmp.postsPublished;
    if (pp.change != null && pp.value !== pp.previous) out.push(`${pp.value} post${pp.value > 1 ? "s" : ""} publié${pp.value > 1 ? "s" : ""} contre ${pp.previous} ${en}.`);
  }
  if (slots?.day) out.push(`Meilleur jour de publication : ${slots.day.label} (${slots.day.posts} posts mesurés).`);
  if (slots?.band) out.push(`Meilleure tranche horaire : ${slots.band.label}.`);
  if (pillars.length >= 2) out.push(`Pilier le plus engageant : ${pillars[0].name}.`);
  return out;
}
