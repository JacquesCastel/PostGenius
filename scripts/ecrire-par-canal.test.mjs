import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const wc = readFileSync(new URL("../components/app/WriteChannels.js", import.meta.url), "utf8");
const page = readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");
const hub = readFileSync(new URL("../components/app/ShellV2.js", import.meta.url), "utf8");
const ds = readFileSync(new URL("../components/app/DirectSchedule.js", import.meta.url), "utf8");

test("écrire par canal : idée, humeur, canaux, une version par canal", () => {
  assert.match(wc, /\/api\/generate/);
  assert.match(wc, /\/api\/networks\/adapt/);
  assert.match(wc, /MOOD_CHOICES/);
  assert.match(wc, /Écrire les \$\{shown\.length\} version/);
  assert.match(wc, /Réécrire depuis LinkedIn/);
  assert.match(wc, /Instagram exige une image/);
});

test("écrire par canal : pied de page brouillon / maintenant / moment", () => {
  assert.match(wc, /Enregistrer en brouillon/);
  assert.match(wc, /Publier maintenant/);
  assert.match(wc, /Choisir le moment/);
  assert.match(wc, /\/api\/drafts\/direct/);
});

test("câblage : vue compose, carte Écrire, préremplissage de Programmer", () => {
  assert.match(page, /view === "compose"/);
  assert.match(page, /<WriteChannels /);
  assert.match(page, /prefill=\{composePrefill\}/);
  assert.match(hub, /id: "compose", title: "Un post"/);
  assert.match(ds, /prefill\?\.texts/);
});

test("l'idée reste la première étape et se conserve vers l'ancien parcours", () => {
  assert.match(wc, /stage === "review" \? 4 : hasText \? 3 : stage === "write" \? 2 : 1/);
  assert.doesNotMatch(wc, /write-advanced/); // plus de lien « Plus d'options » : les sources sont dans les onglets de l'idée
  assert.match(wc, /xl:grid-cols-\[300px_minmax\(0,1fr\)_300px\]/);
});

test("première étape « De quoi voulez-vous parler ? » : idée, angles, dicter, temps forts, article", () => {
  assert.match(wc, /De quoi voulez-vous/);
  assert.match(wc, /POST_ANGLES/);
  assert.match(wc, /NEWS_STARTERS/);
  assert.match(wc, /IdeaSources/);
  assert.match(wc, /Décrivez votre sujet pour continuer/);
  assert.match(wc, /postContext: \{ angle/);
});

const src = readFileSync(new URL("../components/app/IdeaSources.js", import.meta.url), "utf8");
test("idée : cinq origines en onglets sur le même écran (texte libre, lien, document, dictée, vidéo ou audio)", () => {
  for (const l of ["Texte libre", "Lien", "Document", "Dictée", "Vidéo ou audio"]) assert.ok(src.includes(`"${l}"`), l);
  assert.match(src, /\/api\/generate\/source/);
  assert.match(src, /\/api\/repurpose\/media/);
  assert.match(src, /VoiceRecorder/);
  assert.match(wc, /source: \{ title: source\.title/);
});

const prev = readFileSync(new URL("../components/app/ChannelPreview.js", import.meta.url), "utf8");
test("outils LinkedIn dans l'écran d'écriture : mentions, bibliothèque, sondage, premier commentaire, forme, pourquoi, compagnon", () => {
  assert.match(wc, /renderReview/);
  assert.match(wc, /review-main/);
  assert.match(wc, /review-aside/);
  for (const piece of ["ConsignesCheck", "MentionTool", "SnippetTool", "PollTool", "first-comment-input", "result-score", "PostWhy", "ReviewCard", "RefineChat", "PhotoCarouselBlock", "LinkedInPreview", "figures-check"]) {
    const i = page.indexOf("const composeReview");
    assert.ok(page.indexOf(piece, i) > i && page.indexOf(piece, i) < i + 14000, piece);
  }
  assert.match(page, /renderReview=\{composeReview\}/);
  assert.match(prev, /preview-device-\$\{k\}/);
});

test("étape « La relecture » : cinq étapes, outils réservés à la relecture, compléments transmis au moment", () => {
  assert.match(wc, /"La relecture"/);
  assert.match(wc, /Relire mon post →/);
  assert.match(wc, /stage === "review"/);
  assert.match(wc, /extras: Object\.fromEntries/);
  assert.match(ds, /prefill\?\.extras/);
  assert.match(wc, /documentSlides/);
});

test("relecture : l'ancien lien « Voir et améliorer la forme du post » rouvre la page d'optimisation et le texte revient à l'onglet", () => {
  const i = page.indexOf("const composeReview");
  assert.ok(page.indexOf("Voir et améliorer la forme du post →", i) > i);
  assert.match(page, /optimizeSinkRef\.current = setText; openOptimize\(text, "simple"\)/);
  assert.match(page, /else if \(optimizeSinkRef\.current\) \{/);
  assert.match(page, /optimizeSinkRef\.current = null;/);
});

const media = readFileSync(new URL("../components/app/LinkedinMedia.js", import.meta.url), "utf8");
test("relecture : image, vidéo importée, lien YouTube et carrousel dans « Image et médias »", () => {
  assert.match(page, /<LinkedinMedia /);
  assert.match(media, /\/api\/videos/);
  assert.match(media, /parseYouTubeId/);
  assert.match(media, /\/api\/image\/generate/);
  assert.match(media, /renderCarousel/);
  assert.match(media, /un post n'a qu'une seule vidéo/);
  assert.match(wc, /videoUrl: extras\[k\]\?\.videoUrl/);
});
