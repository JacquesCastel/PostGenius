import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { estPdf, messagePdf, PDF_MAX_BYTES } from "../lib/pdfSlides.js";

const lire = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("carrousel : un fichier est reconnu comme PDF par son type ou son extension", () => {
  assert.equal(estPdf({ type: "application/pdf", name: "x" }), true);
  assert.equal(estPdf({ type: "", name: "Carrousel.PDF" }), true);
  assert.equal(estPdf({ type: "image/png", name: "photo.png" }), false);
  assert.equal(estPdf(null), false);
});

test("carrousel : messages clairs pour un PDF protégé ou illisible", () => {
  assert.match(messagePdf({ name: "PasswordException" }), /mot de passe/);
  assert.match(messagePdf({ name: "InvalidPDFException" }), /pas un PDF lisible/);
  assert.match(messagePdf(new Error("autre")), /impossible/);
  assert.ok(PDF_MAX_BYTES >= 10 * 1024 * 1024);
});

test("carrousel : PDF.js est servi par notre serveur (aucun chargement externe) avec sa licence", () => {
  for (const f of ["pdf.min.js", "pdf.worker.min.js", "LICENSE.txt", "README.txt"]) assert.ok(fs.existsSync(new URL(`../public/vendor/pdfjs/${f}`, import.meta.url)), f);
  const lib = lire("lib/pdfSlides.js");
  assert.match(lib, /PDF_VENDOR_DIR = "\/vendor\/pdfjs"/);
  assert.ok(!/https?:\/\//.test(lib.replace(/\/\/.*$/gm, "")), "aucune adresse externe dans le code");
  assert.match(lib, /webpackIgnore: true/);
  assert.ok(!lire("package.json").includes("pdfjs-dist"), "aucune dépendance ajoutée : les fichiers sont dans public/vendor");
});

test("carrousel : le bloc de photos accepte les PDF, garde le format des pages et affiche la visionneuse", () => {
  const page = lire("app/app/page.js");
  assert.match(page, /accept="image\/\*,application\/pdf,\.pdf"/);
  assert.match(page, /estPdf\(f\)/);
  assert.match(page, /"tel-quel"/);
  assert.match(page, /<CarouselViewer slides=\{images\} index=\{vue\} onIndexChange=\{setVue\}/);
  assert.match(page, /data-testid="carousel-ia-viewer"/);
  // l'aperçu LinkedIn reçoit les slides aux quatre endroits où il est affiché avec un post
  assert.equal((page.match(/slides=\{(extras\.documentSlides|resultSlides|d\.documentSlides|post\.documentSlides) \?\? null\}|slides=\{resultSlides\}/g) || []).length, 4);
});

test("carrousel : la visionneuse suit le principe de LinkedIn (flèches, repère n / N, titre) et l'aperçu la montre à la place de l'image", () => {
  const v = lire("components/CarouselViewer.js");
  for (const t of ["carousel-viewer-prev", "carousel-viewer-next", "carousel-viewer-count", "carousel-viewer-title", "ArrowLeft", "ArrowRight"]) assert.ok(v.includes(t), t);
  const apercu = lire("components/LinkedInPreview.js");
  assert.match(apercu, /listeSlides\(slides\)\.length > 0 \? \(/);
  assert.ok(apercu.indexOf("<CarouselViewer") < apercu.indexOf('data-testid="li-image"'), "le carrousel remplace l'image du post");
});
