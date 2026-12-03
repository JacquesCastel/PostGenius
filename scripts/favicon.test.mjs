import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (f) => fs.readFileSync(new URL(f, import.meta.url));

test("icônes : le « V » de Vercéa, plus l'ancien monogramme L et P", () => {
  const svg = read("../public/icon.svg").toString("utf8");
  assert.match(svg, /#C2456F/i, "V rose de la marque");
  assert.match(svg, /#F6E3E0/i, "pastille rose pâle de la marque");
  assert.doesNotMatch(svg, /#ff5a5f/i, "plus de pastille corail de l'ancien monogramme");
});

test("icônes : favicon.ico en trois tailles (16, 32, 48) et icône iPhone en 180 × 180", () => {
  const ico = read("../public/favicon.ico");
  assert.equal(ico.readUInt16LE(0), 0);
  assert.equal(ico.readUInt16LE(2), 1, "type icône");
  const count = ico.readUInt16LE(4);
  const sizes = [];
  for (let i = 0; i < count; i++) sizes.push(ico[6 + i * 16] || 256);
  assert.deepEqual(sizes.sort((a, b) => a - b), [16, 32, 48]);
  const png = read("../public/apple-touch-icon.png");
  assert.equal(png.readUInt32BE(16), 180);
  assert.equal(png.readUInt32BE(20), 180);
});

test("icônes : la page d'accueil les déclare", () => {
  const layout = read("../app/layout.js").toString("utf8");
  assert.match(layout, /\/icon\.svg/);
  assert.match(layout, /\/favicon\.ico/);
  assert.match(layout, /\/apple-touch-icon\.png/);
});

test("icônes : le manifeste utilise les couleurs de la marque et des icônes PNG 192 et 512", () => {
  const m = read("../app/manifest.js").toString("utf8");
  assert.match(m, /theme_color: "#C2456F"/i);
  assert.doesNotMatch(m, /#ff5a5f/i);
  assert.match(m, /icon-192\.png/);
  assert.match(m, /icon-512\.png/);
  assert.equal(read("../public/icon-192.png").readUInt32BE(16), 192);
  assert.equal(read("../public/icon-512.png").readUInt32BE(16), 512);
});

test("icônes : la barre latérale, la barre du haut sur téléphone et son menu utilisent le « V » de la marque", () => {
  const page = read("../app/app/page.js").toString("utf8");
  assert.match(page, /import BrandMark from "@\/components\/v2\/BrandMark"/);
  assert.match(page, /data-testid="app-logo-mobile"[^>]*><BrandMark/);
  assert.match(page, /<BrandMark size=\{26\} \/> Vercéa/);
  assert.doesNotMatch(page, /<div className="bg-\[#ff5a5f\] text-white p-2 rounded-xl shadow-md shadow-\[#ffd5d6\]">\s*<LpMark/);
});

test("marque : plus aucun monogramme L et P dans le code (composant, pages, image de partage)", () => {
  const files = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (["node_modules", ".next", ".git"].includes(e.name)) continue;
      const p = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(p);
      else if (/\.(js|jsx)$/.test(e.name)) files.push(p);
    }
  };
  const root = new URL("..", import.meta.url).pathname.replace(/\/$/, "");
  for (const d of ["app", "components", "lib"]) walk(`${root}/${d}`);
  const offenders = files.filter((f) => /LpMark/.test(fs.readFileSync(f, "utf8")));
  assert.deepEqual(offenders, [], "LpMark ne doit plus être utilisé");
  assert.equal(fs.existsSync(`${root}/components/LpMark.js`), false);
  const og = fs.readFileSync(`${root}/app/opengraph-image.js`, "utf8");
  assert.doesNotMatch(og, />LP</);
  assert.match(og, /#C2456F/);
});
