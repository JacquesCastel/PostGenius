// L'export des contenus éditables doit rester en lecture seule et refuser de tourner sans autorisation.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const src = fs.readFileSync(new URL("./export-contenus-editables.mjs", import.meta.url), "utf8");
const code = src.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");

test("aucune écriture en base", () => {
  assert.doesNotMatch(code, /prisma\.\w+\.(create|createMany|update|updateMany|upsert|delete|deleteMany)\s*\(/);
  assert.doesNotMatch(code, /\$executeRaw|\$queryRawUnsafe|\$transaction/);
});
test("seulement des lectures sur Article et SiteContent", () => {
  const modeles = [...code.matchAll(/prisma\.(\w+)\./g)].map((m) => m[1]).filter((m) => m !== "$disconnect");
  assert.deepEqual([...new Set(modeles)].sort(), ["article", "siteContent"]);
  assert.match(code, /findMany/);
});
test("refuse de tourner sans EXPORT_AUTORISE=oui", () => {
  assert.match(code, /EXPORT_AUTORISE !== "oui"[\s\S]*process\.exit\(2\)/);
});
test("aucune donnée de personne n'est demandée", () => {
  assert.doesNotMatch(code, /prisma\.(user|contactMessage|knowledge|draft|linkedin)/i);
});
