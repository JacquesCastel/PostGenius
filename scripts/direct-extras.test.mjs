import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanDirectItem, planDirectItem } from "../lib/directPostsPlan.js";

const now = new Date("2026-12-01T10:00:00Z");
const base = { asDraft: true };

test("post LinkedIn écrit avec l'IA : mentions, sondage, premier commentaire, version d'origine, sujet et humeur suivent", () => {
  const r = cleanDirectItem({ ...base, channels: [{
    channel: "linkedin_person", text: "Merci @Wharf pour ce contrat signé",
    mentions: [{ name: "Wharf", urn: "urn:li:organization:123" }, { name: "Absent", urn: "urn:li:organization:456" }],
    poll: { question: "Et vous ?", options: ["Oui", "Non"], duration: "THREE_DAYS" },
    firstComment: "  https://exemple.fr  ", generatedText: "Version IA", theme: "Un contrat", mood: "fierte",
  }] }, { now });
  assert.ok(!r.error, r.error);
  const [d] = planDirectItem(r.item);
  assert.equal(d.extras.firstComment, "https://exemple.fr");
  assert.equal(d.extras.generatedText, "Version IA");
  assert.equal(d.extras.mood, "fierte");
  assert.equal(d.extras.theme, "Un contrat");
  assert.deepEqual(JSON.parse(d.extras.mentions).map((m) => m.name), ["Wharf"]); // la mention absente du texte est écartée
  assert.equal(JSON.parse(d.extras.poll).options.length, 2);
});

test("sans compléments : valeurs vides, humeur inconnue ignorée ; Instagram n'en reçoit pas", () => {
  const r = cleanDirectItem({ ...base, imageUrl: null, channels: [{ channel: "linkedin_person", text: "Un texte simple", mood: "inconnue" }] }, { now });
  const [d] = planDirectItem(r.item);
  assert.equal(d.extras.mood, null);
  assert.equal(d.extras.poll, null);
  assert.equal(d.extras.mentions, null);
  assert.equal(d.extras.firstComment, null);
});

test("carrousel de photos : seules les images enregistrées par l'application sont gardées", () => {
  const r = cleanDirectItem({ asDraft: true, channels: [{ channel: "linkedin_person", text: "Un post avec carrousel", documentSlides: ["/api/images/0123456789abcdef.png", "https://exemple.fr/x.png"] }] }, { now });
  const [d] = planDirectItem(r.item);
  const s = JSON.parse(d.extras.documentSlides);
  assert.equal(s.length, 1);
});

test("vidéo importée et lien YouTube d'un post LinkedIn : transmis, lien normalisé, lien invalide ignoré", () => {
  const ok = cleanDirectItem({ asDraft: true, channels: [{ channel: "linkedin_person", text: "Un post avec vidéo", videoUrl: "/api/videos/abc.mp4", youtubeUrl: "https://youtu.be/dQw4w9WgXcQ" }] }, { now });
  const [d] = planDirectItem(ok.item);
  assert.equal(d.extras.videoUrl, "/api/videos/abc.mp4");
  assert.equal(d.extras.youtubeUrl, "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  const bad = cleanDirectItem({ asDraft: true, channels: [{ channel: "linkedin_person", text: "Un post sans vidéo", youtubeUrl: "https://exemple.fr/x" }] }, { now });
  assert.equal(planDirectItem(bad.item)[0].extras.youtubeUrl, null);
});

test("recadrage par canal : Instagram avec sa propre image devient un post à part", () => {
  const A = "/api/images/aaaaaaaaaaaaaaaa.png", B = "/api/images/bbbbbbbbbbbbbbbb.png";
  const r = cleanDirectItem({ ...base, imageUrl: A, channels: [{ channel: "linkedin_person", text: "Un texte LinkedIn assez long pour passer la validation du post." }, { channel: "instagram", text: "Une légende Instagram courte mais valable", imageUrl: B }] }, { now });
  assert.ok(!r.error, r.error);
  const plan = planDirectItem(r.item);
  assert.equal(plan.length, 2);
  assert.equal(plan[0].imageUrl, A);
  assert.equal(plan[1].imageUrl, B);
});
test("recadrage par canal : même image, Instagram reste avec le post LinkedIn", () => {
  const A = "/api/images/aaaaaaaaaaaaaaaa.png";
  const r = cleanDirectItem({ ...base, imageUrl: A, channels: [{ channel: "linkedin_person", text: "Un texte LinkedIn assez long pour passer la validation du post." }, { channel: "instagram", text: "Une légende Instagram courte mais valable", imageUrl: A }] }, { now });
  assert.equal(planDirectItem(r.item).length, 1);
});
test("recadrage par canal : image de canal invalide refusée", () => {
  const r = cleanDirectItem({ ...base, channels: [{ channel: "linkedin_person", text: "Un texte LinkedIn assez long pour passer la validation du post.", imageUrl: "https://evil.example/a.png" }] }, { now });
  assert.ok(r.error);
});
