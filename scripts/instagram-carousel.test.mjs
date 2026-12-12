// Carrousel Instagram : plan de création (lib/directPostsPlan.js), appels envoyés à Instagram (lib/publish-instagram.js, base et réseau simulés) et écrans.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { cleanDirectItem, planDirectItem, parseChannel } from "../lib/directPostsPlan.js";

const now = new Date("2026-12-01T10:00:00Z");
const base = { asDraft: true };
const S = (n) => Array.from({ length: n }, (_, i) => `/api/images/${String(i).padStart(16, "a")}.png`);
const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("canal instagram_carousel reconnu ; 2 à 10 images exigées", () => {
  assert.deepEqual(parseChannel("instagram_carousel"), { kind: "network", network: "instagram", format: "carousel" });
  assert.ok(cleanDirectItem({ ...base, channels: [{ channel: "instagram_carousel", text: "Légende du carrousel" }] }, { now }).error);
  assert.ok(cleanDirectItem({ ...base, channels: [{ channel: "instagram_carousel", text: "Légende du carrousel", documentSlides: S(1) }] }, { now }).error);
  const r = cleanDirectItem({ ...base, channels: [{ channel: "instagram_carousel", text: "Légende du carrousel", documentSlides: S(12) }] }, { now });
  assert.ok(!r.error, r.error);
  assert.equal(r.item.channels[0].slides.length, 10); // Instagram n'en accepte pas plus
});

test("un carrousel devient un post « Instagram seulement » de type carrousel, images dans l'ordre", () => {
  const r = cleanDirectItem({ ...base, channels: [{ channel: "linkedin_person", text: "Texte LinkedIn valable" }, { channel: "instagram_carousel", text: "Légende du carrousel", documentSlides: S(3) }], imageUrl: undefined }, { now });
  assert.ok(!r.error, r.error);
  const plan = planDirectItem(r.item);
  const ig = plan.find((d) => d.target === "instagram");
  assert.equal(ig.type, "carrousel");
  assert.deepEqual(ig.slides, S(3));
  assert.equal(ig.imageUrl, S(3)[0]);
  assert.equal(plan.filter((d) => d.target !== "instagram").length, 1);
});

async function publish(args) {
  const SRC = fs.readFileSync(new URL("../lib/publish-instagram.js", import.meta.url), "utf8");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ig-"));
  const f = path.join(tmp, `ig-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(f, SRC.replace('import { prisma } from "./db";', "const prisma = globalThis.__P;").replace('import { decryptToken } from "./crypto";', "const decryptToken = (t) => t;").replace("setTimeout(r, 5000)", "setTimeout(r, 0)"));
  globalThis.__P = { instagramAccount: { findUnique: async () => ({ pageToken: "tok", expiresAt: null }) } };
  process.env.APP_URL = "https://exemple.fr";
  const calls = [];
  let n = 0;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (u, o) => {
    calls.push({ url: String(u), body: o?.body ? JSON.parse(o.body) : null });
    if (String(u).includes("status_code")) return { ok: true, json: async () => ({ status_code: "FINISHED" }) };
    return { ok: true, json: async () => ({ id: `id${++n}` }) };
  };
  try {
    const m = await import(pathToFileURL(f).href);
    await m.publishToInstagram("u1", args);
  } finally { globalThis.fetch = realFetch; }
  return calls;
}

test("carrousel publié : un conteneur par image, puis un parent CAROUSEL avec la légende, attente, publication", async () => {
  const calls = await publish({ text: "Légende", format: "carousel", slides: S(3) });
  const items = calls.filter((c) => c.body?.is_carousel_item);
  assert.equal(items.length, 3);
  assert.equal(items[0].body.image_url, "https://exemple.fr" + S(3)[0]);
  const parent = calls.find((c) => c.body?.media_type === "CAROUSEL");
  assert.equal(parent.body.children, "id1,id2,id3");
  assert.equal(parent.body.caption, "Légende");
  assert.ok(calls.some((c) => c.url.includes("status_code")));
  assert.ok(calls.at(-1).url.endsWith("/media_publish"));
  assert.equal(calls.at(-1).body.creation_id, "id4");
});

test("carrousel de moins de 2 ou de plus de 10 images refusé avant tout appel", async () => {
  await assert.rejects(publish({ text: "L", format: "carousel", slides: S(1) }), /de 2 à 10 images/);
  await assert.rejects(publish({ text: "L", format: "carousel", slides: S(11) }), /de 2 à 10 images/);
});

test("écrans : format Carrousel, images envoyées avec le canal, publication Instagram seul et couplée", () => {
  const f = read("components/app/InstagramFormat.js");
  assert.match(f, /id: "carousel", label: "Carrousel"/);
  assert.match(f, /instagram_carousel/);
  assert.match(read("components/app/WriteChannels.js"), /igFormat === "carousel" \? \{ documentSlides: igSlides \}/);
  assert.match(read("components/app/DirectSchedule.js"), /igFormat === "carousel" \? \{ documentSlides: igSlides \}/);
  assert.match(read("lib/networkPublish.js"), /format: "carousel", slides: igSlides\(draft\)/);
  assert.match(read("lib/instagramOnly.js"), /Un carrousel Instagram compte au moins 2 images/);
});
