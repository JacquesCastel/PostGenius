// Compte dont seule la page entreprise est connectée (sans profil personnel) : la destination « page » est proposée et choisie d'office,
// au lieu de masquer le choix et de publier sur un profil non connecté (erreur « Compte LinkedIn non connecté », 401).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const src = fs.readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");

test("l'écran de création propose le choix de destination aussi pour une page seule", () => {
  assert.match(src, /const pageOnly = !linkedin\.clientSpace && !linkedin\.connected && linkedin\.orgConnected && orgs\.length > 0;/);
  assert.match(src, /const chooseDest = \(\(linkedin\.connected \|\| pageOnly\) && linkedin\.orgConnected && orgs\.length > 0\) \|\| Boolean\(instagram\);/);
  assert.doesNotMatch(src.slice(src.indexOf("const chooseDest")), /linkedin\.connected && linkedin\.orgConnected && orgs\.length > 0/, "plus de condition « profil ET page » dans l'écran de création");
});

test("la page est choisie d'office, et jamais « profil » ni « les deux versions » sans profil connecté", () => {
  assert.match(src, /if \(pageOnly\) setTarget\(\(t\) => \(t === "person" \|\| t\.startsWith\("both:"\) \? orgs\[0\]\.urn : t\)\)/);
  assert.match(src, /linkedin\.clientSpace \|\| pageOnly \|\| !linkedin\.connected \? \[\] : \[\{ v: "person", label: "Sur mon profil"/);
  assert.match(src, /!linkedin\.clientSpace && !pageOnly \? orgs\.map\(\(o\) => \(\{ v: `both:/);
});

test("la programmation d'un post ne propose pas le profil ni n'avertit « LinkedIn n'est pas connecté » pour une page seule", () => {
  const modal = src.slice(src.indexOf("function ScheduleModal"), src.indexOf("function ScheduleModal") + 40000);
  assert.match(modal, /\(clientName \|\| pageOnly\) && \(draft\.target \?\? "person"\) === "person"/);
  assert.match(modal, /linkedin\.clientSpace \|\| pageOnly \? \[\] : \[\{ v: "person"/);
  assert.equal((modal.match(/\{!linkedin\.connected && !pageOnly && \(/g) || []).length, 2);
});
