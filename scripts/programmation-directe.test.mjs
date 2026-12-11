import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanDirectItem, planDirectItem, parseChannel } from "../lib/directPostsPlan.js";

const now = new Date("2026-12-11T10:00:00Z");
const future = "2026-12-17T08:30:00Z";
const IMG = "/api/images/0123456789abcdef.png";

test("canaux : profil, page LinkedIn, Instagram ; le reste est refusé", () => {
  assert.deepEqual(parseChannel("linkedin_person"), { kind: "linkedin", target: "person" });
  assert.deepEqual(parseChannel("linkedin_org:urn:li:organization:123"), { kind: "linkedin", target: "urn:li:organization:123" });
  assert.deepEqual(parseChannel("instagram"), { kind: "network", network: "instagram" });
  assert.equal(parseChannel("linkedin_org:urn:li:person:1"), null);
  assert.equal(parseChannel("facebook"), null);
});

test("validation : texte, canal, date future, image obligatoire pour Instagram", () => {
  const ok = (o) => cleanDirectItem({ scheduledAt: future, ...o }, { now });
  assert.ok(ok({ channels: [{ channel: "linkedin_person", text: "Bonjour à tous" }] }).item);
  assert.match(ok({ channels: [] }).error, /au moins un canal/);
  assert.match(ok({ channels: [{ channel: "linkedin_person", text: " " }] }).error, /vide/);
  assert.match(ok({ channels: [{ channel: "linkedin_person", text: "x".repeat(3001) }] }).error, /3000/);
  assert.match(ok({ channels: [{ channel: "instagram", text: "Légende" }] }).error, /image/i);
  assert.ok(ok({ channels: [{ channel: "instagram", text: "Légende" }], imageUrl: IMG }).item);
  assert.match(ok({ channels: [{ channel: "linkedin_person", text: "Bonjour" }], imageUrl: "https://x.test/a.png" }).error, /Image invalide/);
  assert.match(cleanDirectItem({ channels: [{ channel: "linkedin_person", text: "Bonjour" }], scheduledAt: "2026-12-01T00:00:00Z" }, { now }).error, /futur/);
  assert.match(ok({ channels: [{ channel: "linkedin_person", text: "A bc" }, { channel: "linkedin_person", text: "A bc" }] }).error, /deux fois/);
  assert.ok(cleanDirectItem({ channels: [{ channel: "linkedin_person", text: "Brouillon" }], asDraft: true }, { now }).item, "un brouillon n'a pas de date");
});

test("plan : Instagram part avec le premier post LinkedIn, ou devient un post à part", () => {
  const mk = (channels, extra = {}) => cleanDirectItem({ scheduledAt: future, imageUrl: IMG, channels, ...extra }, { now }).item;
  const both = planDirectItem(mk([{ channel: "linkedin_person", text: "Texte LinkedIn" }, { channel: "instagram", text: "Légende" }]));
  assert.equal(both.length, 1);
  assert.equal(both[0].target, "person");
  assert.deepEqual(both[0].networks, [{ network: "instagram", text: "Légende" }]);
  const ig = planDirectItem(mk([{ channel: "instagram", text: "Légende" }]));
  assert.equal(ig.length, 1);
  assert.equal(ig[0].target, "instagram");
  const two = planDirectItem(mk([{ channel: "linkedin_person", text: "Je suis là" }, { channel: "linkedin_org:urn:li:organization:9", text: "Nous sommes là" }]));
  assert.deepEqual(two.map((d) => d.target), ["person", "urn:li:organization:9"]);
});

test("plan : statut selon brouillon, validation ou programmation", () => {
  const base = { channels: [{ channel: "linkedin_person", text: "Bonjour" }] };
  assert.equal(planDirectItem(cleanDirectItem({ ...base, scheduledAt: future }, { now }).item)[0].status, "programmé");
  assert.equal(planDirectItem(cleanDirectItem({ ...base, scheduledAt: future, validate: true }, { now }).item)[0].status, "à valider");
  const d = planDirectItem(cleanDirectItem({ ...base, asDraft: true }, { now }).item)[0];
  assert.equal(d.status, "brouillon");
  assert.equal(d.scheduledAt, null);
});

test("création : vérifie l'accès, les canaux connectés et le quota à chaque post, sans toucher au moteur gelé", () => {
  const s = readFileSync(new URL("../lib/directPosts.js", import.meta.url), "utf8");
  assert.match(s, /checkAccess\(userId\)/);
  assert.match(s, /userOwnsTarget\(userId, t\)/);
  assert.match(s, /checkPostQuota\(userId\)/);
  assert.match(readFileSync(new URL("../app/api/drafts/direct/route.js", import.meta.url), "utf8"), /createDirectPosts/);
});

test("écran : entrée « Programmer », carte dans « Écrire », import en lot, route dédiée", () => {
  const page = readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");
  assert.match(page, /view === "schedule" \|\| view === "batch"/);
  assert.match(page, /id: "schedule", label: "Programmer un post"/);
  assert.match(page, /"schedule", "batch"\];/);
  const hub = readFileSync(new URL("../components/app/ShellV2.js", import.meta.url), "utf8");
  assert.match(hub, /id: "schedule", title: "Un texte déjà prêt"/);
  const ds = readFileSync(new URL("../components/app/DirectSchedule.js", import.meta.url), "utf8");
  assert.match(ds, /\/api\/drafts\/direct/);
  assert.match(ds, /Instagram exige une image/);
  assert.match(readFileSync(new URL("../components/app/BatchImport.js", import.meta.url), "utf8"), /reviewBatch/);
});
