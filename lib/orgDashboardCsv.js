import { csvCell } from "./auditKinds.js";

// Export CSV du tableau de bord : une ligne par page ou voix, plus une ligne « Total ». Mêmes règles de confiance que l'écran :
// aucune mesure = cellule vide (jamais 0), taux seulement à partir de 8 posts mesurés. Protégé contre les formules de tableur (csvCell).
const HEAD = ["Page ou voix", "Type", "Publiés", "En attente", "En erreur", "Délai de validation moyen (h)", "Délai de validation médian (h)", "Posts validés suivis", "Posts mesurés", "Impressions", "Réactions", "Taux de réaction", "Assez de posts mesurés (8 minimum)"];

const rateCell = (r) => (r.rate == null ? "" : (r.rate * 100).toFixed(2).replace(".", ",") + " %");
const num = (v) => (v == null ? "" : String(v).replace(".", ","));

export function dashboardCsv(data) {
  const line = (label, kind, t, r, d) => [label, kind, t.published, t.pending, t.error, num(d?.avgHours), num(d?.medianHours), d?.n ?? 0, r.measured, r.impressions ?? "", r.reactions ?? "", rateCell(r), r.enough ? "oui" : "non"];
  const lines = [HEAD.map(csvCell).join(";")];
  for (const r of data.rows) lines.push(line(r.label, r.kind === "page" ? "page" : "voix personnelle", r, r, r.delay).map(csvCell).join(";"));
  lines.push(line("Total", "", data.totals, data.results, data.delay).map(csvCell).join(";"));
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}
