// « Programmer directement » : vidéo ou carrousel (document) pour les posts LinkedIn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cleanDirectItem, planDirectItem } from "../lib/directPostsPlan.js";

const now = new Date("2026-12-01T10:00:00Z");
const base = { asDraft: true };
const S = (n) => Array.from({ length: n }, (_, i) => `/api/images/${String(i).padStart(16, "b")}.png`);
const VID = "/api/videos/abcdefghij1_0123456789abcdef.mp4";
const TXT = "Un post LinkedIn programmé directement";

test("une vidéo LinkedIn est conservée dans les compléments du post", () => {
  const r = cleanDirectItem({ ...base, channels: [{ channel: "linkedin_person", text: TXT, videoUrl: VID }] }, { now });
  assert.ok(!r.error, r.error);
  const [d] = planDirectItem(r.item);
  assert.equal(d.extras.videoUrl, VID);
});

test("un carrousel LinkedIn : jusqu'à 20 images, dans l'ordre, enregistrées comme documentSlides", () => {
  const r = cleanDirectItem({ ...base, channels: [{ channel: "linkedin_person", text: TXT, documentSlides: S(25) }] }, { now });
  assert.ok(!r.error, r.error);
  const [d] = planDirectItem(r.item);
  assert.deepEqual(JSON.parse(d.extras.documentSlides), S(20));
});

test("des images hors du stockage de l'application sont ignorées", () => {
  const r = cleanDirectItem({ ...base, channels: [{ channel: "linkedin_person", text: TXT, documentSlides: ["https://evil.example/a.png", ...S(2)] }] }, { now });
  const [d] = planDirectItem(r.item);
  assert.deepEqual(JSON.parse(d.extras.documentSlides), S(2));
});

test("écran : choix Image seule / Vidéo / Carrousel, envoyé avec chaque canal LinkedIn", () => {
  const s = fs.readFileSync(new URL("../components/app/DirectSchedule.js", import.meta.url), "utf8");
  assert.match(s, /data-testid="direct-linkedin-media"/);
  assert.match(s, /liKind === "video" && liVideo\?\.url \? \{ videoUrl: liVideo\.url \}/);
  assert.match(s, /liKind === "carousel" && liSlides\.length \? \{ documentSlides: liSlides \}/);
  assert.match(s, /Un carrousel LinkedIn exige au moins 2 images/);
});
