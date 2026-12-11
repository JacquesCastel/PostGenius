import test from "node:test";
import assert from "node:assert/strict";
import { parseCsv, reviewBatch, editCell, reviewGrid, parseChannels, parseDate, parseTime } from "../lib/batchImport.js";

const ctx = { hasPerson: true, hasInstagram: true, orgs: [{ urn: "urn:li:organization:9", name: "Wharf" }] };
const now = new Date(2026, 11, 11, 10, 0);

test("CSV : séparateur ; ou ,, guillemets et retours à la ligne dans un champ", () => {
  assert.deepEqual(parseCsv("a;b\n1;2"), [["a", "b"], ["1", "2"]]);
  assert.deepEqual(parseCsv("a,b\n1,\"x, y\"\n"), [["a", "b"], ["1", "x, y"]]);
  assert.deepEqual(parseCsv('a;b\n1;"ligne 1\nligne 2 ""citée"""'), [["a", "b"], ["1", 'ligne 1\nligne 2 "citée"']]);
  assert.deepEqual(parseCsv("﻿a;b\r\n1;2\r\n"), [["a", "b"], ["1", "2"]]);
});

test("dates et heures : formats français et ISO, heure par défaut", () => {
  assert.deepEqual(parseDate("15/12/2026"), { y: 2026, mo: 12, d: 15 });
  assert.deepEqual(parseDate("2026-12-15"), { y: 2026, mo: 12, d: 15 });
  assert.equal(parseDate("demain"), null);
  assert.deepEqual(parseTime("8h30"), { h: 8, mi: 30 });
  assert.deepEqual(parseTime("12:15"), { h: 12, mi: 15 });
  assert.equal(parseTime("25:00"), null);
  assert.equal(parseTime("").defaulted, true);
});

test("canaux : linkedin, page, instagram, combinaisons, refus", () => {
  assert.deepEqual(parseChannels("linkedin+instagram", ctx).keys, ["linkedin_person", "instagram"]);
  assert.deepEqual(parseChannels("Page", ctx).keys, ["linkedin_org:urn:li:organization:9"]);
  assert.deepEqual(parseChannels("LinkedIn", { ...ctx, hasPerson: false }).keys, ["linkedin_org:urn:li:organization:9"]);
  assert.match(parseChannels("instagram", { ...ctx, hasInstagram: false }).error, /non connecté/);
  assert.match(parseChannels("facebook", ctx).error, /pas encore/);
  assert.match(parseChannels("tiktok", ctx).error, /inconnu/);
  assert.match(parseChannels("", ctx).error, /manquant/);
});

test("contrôle du lot : lignes prêtes et lignes à corriger", () => {
  const csv = "date;heure;canaux;texte\n15/12/2026;08:30;linkedin;Premier post\n16/12/2026;12:15;linkedin+instagram;Deuxième post\n01/12/2026;09:00;linkedin;Trop tard\n17/12/2026;09:00;tiktok;Texte\n18/12/2026;;linkedin;\n";
  const { rows } = reviewBatch(csv, ctx, { now });
  assert.equal(rows.length, 5);
  assert.deepEqual(rows.map((r) => r.errors.length), [0, 0, 1, 1, 1]);
  assert.equal(rows[2].errors[0], "Date passée");
  assert.deepEqual(rows[1].channels, ["linkedin_person", "instagram"]);
  assert.ok(rows[0].scheduledAt);
  assert.match(reviewBatch("x;y\n1;2", ctx, { now }).error, /Colonnes attendues/);
  assert.match(reviewBatch("", ctx, { now }).error, /vide/);
});

test("correction d'une ligne : la cellule modifiée est recontrôlée", () => {
  const csv = "date;heure;canaux;texte\n01/12/2026;09:00;linkedin;Trop tard\n";
  const grid = parseCsv(csv);
  assert.equal(reviewGrid(grid, ctx, { now }).rows[0].errors[0], "Date passée");
  const fixed = editCell(grid, 1, "date", "20/12/2026");
  const r = reviewGrid(fixed, ctx, { now }).rows[0];
  assert.equal(r.errors.length, 0);
  assert.equal(r.cells.date, "20/12/2026");
  assert.equal(grid[1][0], "01/12/2026", "le tableau d'origine n'est pas modifié");
});
