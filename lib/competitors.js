// Suivi manuel des concurrents : nettoyage des saisies et comparaison avec ses propres chiffres. Fonctions pures.
export const MAX_COMPETITORS = 10;
export const MONTHS_SHOWN = 12;
const MAX_COUNT = 1_000_000_000;

export const isMonth = (m) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(m ?? ""));
export const currentMonth = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

export function cleanCompetitor(body) {
  const name = String(body?.name ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  let url = String(body?.url ?? "").trim();
  if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
  if (url && !/^https?:\/\/([a-z0-9-]+\.)*linkedin\.com\//i.test(url)) return { error: "Le lien doit être celui d'une page LinkedIn." };
  if (!name) return { error: "Donnez un nom à ce concurrent." };
  return { name, url: url ? url.slice(0, 300) : null };
}

const count = (v) => {
  if (v === "" || v == null) return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= MAX_COUNT ? Math.round(n) : NaN;
};

export function cleanEntry(body) {
  if (!isMonth(body?.month)) return { error: "Mois invalide." };
  const data = { month: body.month };
  for (const k of ["followers", "posts", "reactions", "comments"]) {
    data[k] = count(body?.[k]);
    if (Number.isNaN(data[k])) return { error: "Les chiffres doivent être des nombres positifs." };
  }
  data.note = String(body?.note ?? "").replace(/\s+/g, " ").trim().slice(0, 200) || null;
  if (["followers", "posts", "reactions", "comments"].every((k) => data[k] == null)) return { error: "Saisissez au moins un chiffre." };
  return data;
}

// Interactions (réactions + commentaires) par post publié ce mois-là ; null si on ne peut pas le calculer.
export function perPost(e) {
  if (!e?.posts || (e.reactions == null && e.comments == null)) return null;
  return ((e.reactions ?? 0) + (e.comments ?? 0)) / e.posts;
}

const prevMonth = (m) => { const [y, mo] = m.split("-").map(Number); const d = new Date(y, mo - 2, 1); return currentMonth(d); };
const fmt = (n) => Math.round(n).toLocaleString("fr-FR");

// own : { posts, engagements } du mois ; competitors : [{ id, name, entries: [{ month, ... }] }]
export function benchmark(own, competitors, month) {
  const rows = competitors.map((c) => {
    const e = c.entries.find((x) => x.month === month) ?? null;
    const before = c.entries.find((x) => x.month === prevMonth(month)) ?? null;
    return {
      id: c.id, name: c.name,
      posts: e?.posts ?? null, followers: e?.followers ?? null,
      followersChange: e?.followers != null && before?.followers != null ? e.followers - before.followers : null,
      perPost: e ? perPost(e) : null,
    };
  });
  const ownPerPost = own.posts > 0 && own.engagements != null ? own.engagements / own.posts : null;
  const withPosts = rows.filter((r) => r.posts != null);
  const withPer = rows.filter((r) => r.perPost != null);
  const headlines = [];
  if (withPosts.length) {
    const avg = withPosts.reduce((s, r) => s + r.posts, 0) / withPosts.length;
    headlines.push(`Vous avez publié ${own.posts} post${own.posts > 1 ? "s" : ""} ce mois-ci, contre ${fmt(avg)} en moyenne chez ${withPosts.length > 1 ? `vos ${withPosts.length} concurrents suivis` : withPosts[0].name}.`);
  }
  if (withPer.length) {
    const best = [...withPer].sort((a, b) => b.perPost - a.perPost)[0];
    headlines.push(ownPerPost == null
      ? `Chez ${best.name}, chaque post génère ${fmt(best.perPost)} interactions en moyenne.`
      : best.perPost > ownPerPost
        ? `${best.name} obtient ${fmt(best.perPost)} interactions par post, contre ${fmt(ownPerPost)} pour vous.`
        : `Vous obtenez ${fmt(ownPerPost)} interactions par post, devant le meilleur concurrent suivi (${best.name}, ${fmt(best.perPost)}).`);
  }
  const grow = rows.filter((r) => r.followersChange != null).sort((a, b) => b.followersChange - a.followersChange)[0];
  if (grow && grow.followersChange !== 0) headlines.push(`${grow.name} ${grow.followersChange > 0 ? "gagne" : "perd"} ${fmt(Math.abs(grow.followersChange))} abonné${Math.abs(grow.followersChange) > 1 ? "s" : ""} sur le mois.`);
  return { rows, own: { posts: own.posts, perPost: ownPerPost }, headlines };
}
