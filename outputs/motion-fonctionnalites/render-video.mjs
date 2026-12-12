// Rend l'animation en vidéo : temps piloté image par image (Playwright) puis assemblage (ffmpeg).
// Usage : node render-video.mjs [sortie.mp4] [--fps=30] [--only=t1,t2,...]  (--only : quelques images de contrôle en PNG)
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Playwright : installé dans le projet, ou globalement (NODE_PATH / /opt/node-tools)
const req = createRequire(import.meta.url);
let playwright;
for (const base of [null, "/opt/node-tools/node_modules/"]) { try { playwright = base ? createRequire(base)("playwright") : req("playwright"); break; } catch {} }
if (!playwright) { console.error("Playwright introuvable : npm i -D playwright"); process.exit(1); }
const { chromium } = playwright;
const here = path.dirname(new URL(import.meta.url).pathname);
const out = process.argv.find((a) => a.endsWith(".mp4")) ?? path.join(here, "vercea-fonctionnalites.mp4");
const fps = Number((process.argv.find((a) => a.startsWith("--fps=")) ?? "--fps=30").slice(6));
const only = (process.argv.find((a) => a.startsWith("--only=")) ?? "").slice(7).split(",").filter(Boolean).map(Number);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(path.join(here, "index.html")).href + "?rec=1");
await page.evaluate(() => document.fonts.ready);
const total = await page.evaluate(() => window.TOTAL);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "motion-"));
if (only.length) {
  for (const t of only) { await page.evaluate((x) => window.frame(x), t); await page.screenshot({ path: path.join(here, `controle-${String(t).replace(".", "_")}.png`) }); }
  await browser.close(); console.log("Images de contrôle écrites dans", here); process.exit(0);
}
const n = Math.round(total * fps);
for (let i = 0; i < n; i++) {
  await page.evaluate((x) => window.frame(x), i / fps);
  await page.screenshot({ path: path.join(dir, `f${String(i).padStart(5, "0")}.jpg`), type: "jpeg", quality: 93 });
}
await browser.close();
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", path.join(dir, "f%05d.jpg"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "medium", "-movflags", "+faststart", out]);
fs.rmSync(dir, { recursive: true, force: true });
console.log(`Vidéo : ${out} (${total.toFixed(1)} s, ${n} images)`);
