import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { nextBestSlots } from "../lib/bestSlot.js";

// Jeudi 3 décembre 2026, 10 h
const from = new Date(2026, 11, 3, 10, 0, 0);

test("les prochains créneaux conseillés tombent sur les bons jours, à la bonne heure", () => {
  const r = nextBestSlots({ days: [2, 4], time: "08:30" }, { from, count: 3 });
  assert.deepEqual(r.map((d) => [d.getDate(), d.getHours(), d.getMinutes()]), [[8, 8, 30], [10, 8, 30], [15, 8, 30]]);
});

test("le jour même compte seulement si l'heure n'est pas passée, et l'heure du profil sert de repli", () => {
  assert.equal(nextBestSlots({ days: [4], time: null }, { from, fallbackTime: "11:00" })[0].getDate(), 3);
  assert.equal(nextBestSlots({ days: [4], time: "09:00" }, { from })[0].getDate(), 10);
});

test("les créneaux déjà proposés sont écartés ; sans jours conseillés, rien", () => {
  const first = nextBestSlots({ days: [2, 4], time: "08:30" }, { from })[0];
  assert.equal(nextBestSlots({ days: [2, 4], time: "08:30" }, { from, skip: [first] })[0].getDate(), 10);
  assert.deepEqual(nextBestSlots({ days: [] }, { from }), []);
  assert.deepEqual(nextBestSlots(null, { from }), []);
});

test("l'écran de programmation et le calendrier utilisent ces créneaux", () => {
  const s = fs.readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");
  assert.match(s, /nextBestSlots\(coachSlots/);
  assert.match(s, /data-testid=\{`schedule-\$\{key\}`\}/);
  assert.match(s, /calendar-mode-\$\{k\}/);
  assert.match(s, /calendar-best-slot/);
  assert.match(s, /Semaine précédente/);
});
