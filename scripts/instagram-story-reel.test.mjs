// Stories et réels Instagram : plan de création (lib/directPostsPlan.js) et appels envoyés à Instagram (lib/publish-instagram.js, base et réseau simulés).
// Lancer : node --test scripts/instagram-story-reel.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { cleanDirectItem, planDirectItem, parseChannel } from "../lib/directPostsPlan.js";

const now = new Date("2026-12-01T10:00:00Z");
const base = { asDraft: true };
const IMG = "/api/images/aaaaaaaaaaaaaaaa.png";
const VID = "/api/videos/abcdefghij1_0123456789abcdef.mp4";
const LI = "Un texte LinkedIn assez long pour passer la validation du post.";

test("canaux story et réel reconnus", () => {
  assert.deepEqual(parseChannel("instagram_story"), { kind: "network", network: "instagram", format: "story" });
  assert.deepEqual(parseChannel("instagram_reel"), { kind: "network", network: "instagram", format: "reel" });
});

test("réel : vidéo obligatoire ; devient un post Instagram seul de type reel avec sa vidéo, sans image", () => {
  assert.ok(cleanDirectItem({ ...base, channels: [{ channel: "instagram_reel", text: "Légende du réel" }] }, { now }).error);
  const r = cleanDirectItem({ ...base, imageUrl: IMG, channels: [{ channel: "linkedin_person", text: LI }, { channel: "instagram_reel", text: "Légende du réel", videoUrl: VID }] }, { now });
  assert.ok(!r.error, r.error);
  const plan = planDirectItem(r.item);
  assert.equal(plan.length, 2);
  assert.equal(plan[0].type, undefined);
  assert.equal(plan[1].type, "reel");
  assert.equal(plan[1].target, "instagram");
  assert.equal(plan[1].videoUrl, VID);
  assert.equal(plan[1].imageUrl, null);
});

test("story : image ou vidéo, légende facultative", () => {
  assert.ok(cleanDirectItem({ ...base, channels: [{ channel: "instagram_story", text: "" }] }, { now }).error);
  const a = cleanDirectItem({ ...base, imageUrl: IMG, channels: [{ channel: "instagram_story", text: "" }] }, { now });
  assert.ok(!a.error, a.error);
  const [pa] = planDirectItem(a.item);
  assert.equal(pa.type, "story"); assert.equal(pa.imageUrl, IMG); assert.equal(pa.videoUrl, null);
  const b = cleanDirectItem({ ...base, channels: [{ channel: "instagram_story", text: "", videoUrl: VID }] }, { now });
  assert.ok(!b.error, b.error);
  const [pb] = planDirectItem(b.item);
  assert.equal(pb.videoUrl, VID); assert.equal(pb.imageUrl, null);
});

test("vidéo hors du stockage de l'application refusée", () => {
  const r = cleanDirectItem({ ...base, channels: [{ channel: "instagram_reel", text: "Légende", videoUrl: "https://evil.example/v.mp4" }] }, { now });
  assert.ok(r.error);
});

test("un post Instagram classique exige toujours une image", () => {
  assert.ok(cleanDirectItem({ ...base, channels: [{ channel: "instagram", text: "Une légende valable" }] }, { now }).error);
});

async function publish(args) {
  const SRC = fs.readFileSync(new URL("../lib/publish-instagram.js", import.meta.url), "utf8");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ig-"));
  const f = path.join(tmp, `ig-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(f, SRC.replace('import { prisma } from "./db";', "const prisma = globalThis.__P;").replace('import { decryptToken } from "./crypto";', "const decryptToken = (t) => t;").replace("setTimeout(r, 5000)", "setTimeout(r, 1)"));
  globalThis.__P = { instagramAccount: { findUnique: async () => ({ pageToken: "tok", expiresAt: null }) } };
  process.env.APP_URL = "https://exemple.fr";
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (u, o) => {
    calls.push({ url: String(u), body: o?.body ? JSON.parse(o.body) : null });
    if (String(u).includes("status_code")) return { ok: true, json: async () => ({ status_code: "FINISHED" }) };
    return { ok: true, json: async () => ({ id: "123" }) };
  };
  try {
    const m = await import(pathToFileURL(f).href);
    await m.publishToInstagram("u1", args);
  } finally { globalThis.fetch = realFetch; }
  return calls;
}

test("réel publié : media_type REELS, vidéo à adresse publique, légende, attente du traitement", async () => {
  const calls = await publish({ text: "Légende", videoUrl: VID, format: "reel" });
  const c = calls[0].body;
  assert.equal(c.media_type, "REELS");
  assert.equal(c.video_url, "https://exemple.fr/api/media/instagram-video/abcdefghij1_0123456789abcdef.mp4");
  assert.equal(c.caption, "Légende");
  assert.ok(calls.some((x) => x.url.includes("status_code")));
  assert.ok(calls.at(-1).url.endsWith("/media_publish"));
});

test("story image : media_type STORIES, pas de légende, pas d'attente", async () => {
  const calls = await publish({ text: "ignoré", imageUrl: IMG, format: "story" });
  const c = calls[0].body;
  assert.equal(c.media_type, "STORIES");
  assert.equal(c.image_url, "https://exemple.fr" + IMG);
  assert.equal(c.caption, undefined);
  assert.ok(!calls.some((x) => x.url.includes("status_code")));
});

test("« Réel / Story » : sixième choix de l'idée, écran dédié relié à Programmer et à l'enregistrement direct", () => {
  const idea = fs.readFileSync(new URL("../components/app/IdeaSources.js", import.meta.url), "utf8");
  const write = fs.readFileSync(new URL("../components/app/WriteChannels.js", import.meta.url), "utf8");
  const screen = fs.readFileSync(new URL("../components/app/ReelStory.js", import.meta.url), "utf8");
  assert.match(idea, /\["reel", "Réel \/ Story"\]/);
  assert.match(write, /onOpenReel=\{instagram \? \(\) => setStage\("reel"\) : null\}/);
  assert.match(write, /stage === "reel"\) return <ReelStory/);
  assert.match(screen, /igChannelKey\(format\)/);
  assert.match(screen, /igFormat: format, igVideo: video/);
});

import { parseInstagramStats, needsCapture } from "../lib/networkStatsParse.js";
test("statistiques d'une story : les réponses comptent comme commentaires, pas de j'aime", () => {
  const ins = { data: [{ name: "reach", values: [{ value: 40 }] }, { name: "views", values: [{ value: 55 }] }, { name: "replies", values: [{ value: 3 }] }, { name: "shares", values: [{ value: 2 }] }] };
  const s = parseInstagramStats(null, ins, "story");
  assert.deepEqual(s, { reach: 40, impressions: 55, likes: null, comments: 3, shares: 2, saves: null });
});
test("relevé d'une story : toutes les 2 h pendant 24 h, jamais après ; un réel suit la règle des posts", () => {
  const pub = new Date("2026-12-10T10:00:00Z");
  const np = (type, statsAt, h) => ({ status: "publié", externalId: "1", publishedAt: pub, statsAt, draft: { type }, _now: new Date(pub.getTime() + h * 3600000) });
  const go = (x) => needsCapture(x, x._now);
  assert.equal(go(np("story", null, 1)), true);
  assert.equal(go(np("story", new Date(pub.getTime() + 1 * 3600000), 2)), false);
  assert.equal(go(np("story", new Date(pub.getTime() + 1 * 3600000), 4)), true);
  assert.equal(go(np("story", new Date(pub.getTime() + 20 * 3600000), 30)), false);
  assert.equal(go(np("reel", new Date(pub.getTime() + 1 * 3600000), 14)), true);
});
