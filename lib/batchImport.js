// Import en lot : lit un fichier CSV (date, heure, canaux, texte) et prépare une ligne de contrôle par post. Fonctions pures.
export const BATCH_HEADERS = ["date", "heure", "canaux", "texte"];
export const BATCH_TEMPLATE = "date;heure;canaux;texte\n15/12/2026;08:30;linkedin;Votre premier post LinkedIn\n16/12/2026;12:15;linkedin+instagram;Un post pour LinkedIn et Instagram\n";

// Découpe un CSV (séparateur « ; » ou « , », champs entre guillemets, retours à la ligne dans un champ).
export function parseCsv(input) {
  const text = String(input ?? "").replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const first = text.split("\n", 1)[0] ?? "";
  const sep = (first.match(/;/g) || []).length >= (first.match(/,/g) || []).length ? ";" : ",";
  const rows = [];
  let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === sep) { row.push(cell); cell = ""; }
    else if (ch === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const norm = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

export function parseDate(s) {
  const t = String(s ?? "").trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return { y: +m[1], mo: +m[2], d: +m[3] };
  m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (m) return { y: +m[3], mo: +m[2], d: +m[1] };
  return null;
}

export function parseTime(s) {
  const t = String(s ?? "").trim().toLowerCase();
  if (!t) return { h: 8, mi: 30, defaulted: true };
  const m = t.match(/^(\d{1,2})\s*[:h]\s*(\d{2})?$/);
  if (!m) return null;
  const h = +m[1], mi = m[2] ? +m[2] : 0;
  return h < 24 && mi < 60 ? { h, mi } : null;
}

// Canaux d'une cellule (« linkedin+instagram », « page », « ig »…) → clés de canaux, ou { error }.
export function parseChannels(cell, ctx) {
  const parts = String(cell ?? "").split(/[+,/|&]|\bet\b/).map(norm).filter(Boolean);
  if (!parts.length) return { error: "Canal manquant" };
  const keys = [];
  for (const p of parts) {
    let k = null;
    if (/^(instagram|insta|ig)$/.test(p)) k = ctx.hasInstagram ? "instagram" : { error: "Instagram non connecté" };
    else if (/^(page|linkedin page|linkedin-page)/.test(p)) k = ctx.orgs?.[0] ? `linkedin_org:${ctx.orgs[0].urn}` : { error: "Aucune page LinkedIn connectée" };
    else if (/^(linkedin|profil|linkedin profil|perso)$/.test(p)) k = ctx.hasPerson ? "linkedin_person" : ctx.orgs?.[0] ? `linkedin_org:${ctx.orgs[0].urn}` : { error: "LinkedIn non connecté" };
    else if (/^facebook|^fb$/.test(p)) k = { error: "Facebook n'est pas encore disponible" };
    else k = { error: `Canal inconnu : ${p}` };
    if (typeof k === "object") return k;
    if (!keys.includes(k)) keys.push(k);
  }
  return { keys };
}

// Lignes de contrôle d'un tableau déjà découpé (première ligne = noms de colonnes) : { n, cells, channels, text, scheduledAt (ISO), errors[] }.
// `cells` garde le texte brut de chaque colonne : l'écran les rend modifiables, puis recontrôle. `now` est injectable pour les tests.
export function reviewGrid(rows, ctx, { now = new Date() } = {}) {
  if (!rows.length) return { rows: [], error: "Le fichier est vide." };
  const head = rows[0].map(norm);
  const col = (name) => head.indexOf(name);
  const iD = col("date"), iH = col("heure"), iC = col("canaux"), iT = col("texte");
  if (iD < 0 || iC < 0 || iT < 0) return { rows: [], error: "Colonnes attendues : date, heure, canaux, texte (la première ligne doit les nommer)." };
  const out = rows.slice(1).map((r, i) => {
    const errors = [];
    const cells = { date: r[iD] ?? "", heure: iH >= 0 ? r[iH] ?? "" : "", canaux: r[iC] ?? "", texte: r[iT] ?? "" };
    const ch = parseChannels(cells.canaux, ctx);
    if (ch.error) errors.push(ch.error);
    const text = String(cells.texte).replace(/\r\n/g, "\n").trim();
    if (text.length < 3) errors.push("Texte manquant");
    const d = parseDate(cells.date);
    const t = parseTime(cells.heure);
    let scheduledAt = null;
    if (!d) errors.push("Date invalide");
    else if (!t) errors.push("Heure invalide");
    else {
      const dt = new Date(d.y, d.mo - 1, d.d, t.h, t.mi);
      if (isNaN(dt) || dt.getMonth() !== d.mo - 1) errors.push("Date invalide");
      else if (dt <= now) errors.push("Date passée");
      else scheduledAt = dt.toISOString();
    }
    return { n: i + 1, cells, channels: ch.keys ?? [], text, scheduledAt, errors };
  });
  return { rows: out };
}

export function reviewBatch(csv, ctx, opts) {
  return reviewGrid(parseCsv(csv), ctx, opts);
}

// Remplace une cellule d'un tableau de lignes brutes (ligne de données `n`, colonne par son nom) ; renvoie un nouveau tableau.
export function editCell(grid, n, column, value) {
  const head = grid[0]?.map(norm) ?? [];
  const idx = head.indexOf(column);
  if (idx < 0 || !grid[n]) return grid;
  return grid.map((r, i) => (i === n ? Object.assign([...r], { [idx]: value }) : r));
}
