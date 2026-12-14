import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const cal = readFileSync(new URL("../components/app/PlanningCalendar.js", import.meta.url), "utf8");
const page = readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");
test("calendrier : signale les brouillons sans date et propose le prochain post", () => {
  assert.match(cal, /data-testid="planning-loose"/);
  assert.match(cal, /data-testid="planning-go-drafts"/);
  assert.match(cal, /data-testid="planning-jump"/);
  assert.match(page, /onGoDrafts=\{\(\) => \{ setPostsMode\("list"\); setListCol\("brouillon"\)/);
});
test("calendrier : s'ouvre sur le prochain post si la semaine en cours est vide", () => {
  assert.match(cal, /const nx = evs\.find\(\(e\) => e\.date >= wk1\)/);
});
test("programmer depuis la création : la fermeture qui suit ne supprime pas le brouillon", () => {
  assert.match(page, /const scheduledOkRef = useRef\(false\)/);
  assert.match(page, /scheduledOkRef\.current = true;/);
  assert.match(page, /if \(scheduleFromCreate && !justScheduled\) \{/);
});
test("après une programmation, la liste des posts est relue côté serveur", () => {
  assert.match(page, /scheduledOkRef\.current = true;[\s\S]{0,300}fetch\("\/api\/drafts"\)/);
});
test("après une programmation : accès direct au calendrier", () => {
  assert.match(page, /data-testid="scheduled-see-calendar"/);
});
test("Connexions : message d'accès progressif tant qu'Instagram n'est pas connecté", () => {
  assert.match(page, /data-testid="instagram-review-notice"/);
});
