// Bilan mensuel de l'organisation : parties pures (dates et texte), testées dans scripts/org-digest.test.mjs.
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
const nf = (n) => Number(n).toLocaleString("fr-FR");

export function parisNow(now) {
  const f = Object.fromEntries(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", hour12: false, day: "2-digit", month: "2-digit", year: "numeric" }).formatToParts(now).map((p) => [p.type, p.value]));
  return { hour: Number(f.hour) % 24, day: Number(f.day), month: Number(f.month), year: Number(f.year) };
}

// Mois civil qui vient de s'écouler : { year, month, key, from, to } (bornes UTC, `to` exclu)
export function previousMonth(now) {
  const p = parisNow(now);
  const prev = new Date(Date.UTC(p.year, p.month - 2, 1));
  const year = prev.getUTCFullYear(), month = prev.getUTCMonth() + 1;
  return { year, month, key: `${year}-${String(month).padStart(2, "0")}`, from: prev, to: new Date(Date.UTC(year, month, 1)) };
}

// Texte du bilan : fonction pure (testée). `data` = résultat de loadOrgDashboard.
export function orgDigestContent(data, monthLabel) {
  const { totals, results, delay, rows } = data;
  const parts = [];
  parts.push(`En ${esc(monthLabel)} : <strong>${plural(totals.published, "post publié", "posts publiés")}</strong>, ${totals.pending} en attente de validation${totals.error ? `, <strong>${plural(totals.error, "post en erreur", "posts en erreur")}</strong>` : ""}.`);
  // Résultats LinkedIn : toujours avec le nombre de posts mesurés ; pas de taux sous le seuil
  if (results.measured > 0) {
    let line = `Résultats LinkedIn : <strong>${nf(results.impressions)} impressions</strong> et ${nf(results.reactions)} réactions sur ${plural(results.measured, "post mesuré", "posts mesurés")}.`;
    if (results.enough && results.rate != null) line += ` Taux de réaction : ${(results.rate * 100).toFixed(1).replace(".", ",")} %.`;
    else line += ` Pas assez de posts mesurés pour parler de tendance (${results.measured} sur ${results.measured + results.needed} nécessaires).`;
    parts.push(line);
  } else if (totals.published > 0) {
    parts.push("Résultats LinkedIn : pas de mesure ce mois-ci pour ces posts (compte non connecté ou posts trop récents).");
  }
  if (delay.n > 0) {
    const h = (v) => (v < 48 ? `${String(v).replace(".", ",")} h` : `${String(Math.round((v / 24) * 10) / 10).replace(".", ",")} jours`);
    parts.push(`Validation : délai moyen de <strong>${h(delay.avgHours)}</strong> sur ${plural(delay.n, "post validé", "posts validés")}${delay.enough ? ` (médiane ${h(delay.medianHours)})` : ` (${delay.n} sur ${delay.n + delay.needed} posts nécessaires pour une moyenne fiable)`}.`);
  }
  const top = rows.filter((r) => r.published > 0).slice(0, 5);
  if (top.length) parts.push(`<strong>Par page et par voix</strong><br>${top.map((r) => `${esc(r.label)} : ${plural(r.published, "post", "posts")}${r.measured ? `, ${nf(r.impressions)} impressions (${r.measured} mesurés)` : ""}`).join("<br>")}`);
  const subject = `Bilan de ${monthLabel} : ${plural(totals.published, "post publié", "posts publiés")}${totals.pending ? `, ${totals.pending} en attente` : ""}`;
  return { subject, preheader: `${plural(totals.published, "post publié", "posts publiés")} en ${monthLabel}`, paragraphs: parts };
}

