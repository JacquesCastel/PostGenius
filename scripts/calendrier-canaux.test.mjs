import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { postChannels } from "../lib/postChannels.js";

const page = readFileSync(new URL("../app/app/page.js", import.meta.url), "utf8");

test("calendrier : canaux d'un post (LinkedIn, Instagram seul, LinkedIn + Instagram) et pastilles", () => {
  assert.deepEqual(postChannels({ target: "instagram" }), ["instagram"]);
  assert.deepEqual(postChannels({ target: "person" }), ["linkedin"]);
  assert.deepEqual(postChannels({ target: "person", networkPosts: [{ network: "instagram" }] }), ["linkedin", "instagram"]);
  assert.match(page, /data-testid=\{`badge-\$\{c\}`\}/);
});

test("calendrier : filtre par canal, « Programmer ici » sur un jour, trois entrées de création", () => {
  assert.match(page, /data-testid="calendar-channel-filter"/);
  assert.match(page, /chan === "all" \|\| postChannels\(d\)\.includes\(chan\)/);
  assert.match(page, /data-testid="calendar-create-at"/);
  for (const t of ["calendar-go-create", "calendar-go-direct", "calendar-go-batch"]) assert.ok(page.includes(`data-testid="${t}"`), t);
  assert.match(page, /onCreateAt=\{\(d\) => \{ setDirectDate\(d\); setView\("schedule"\)/);
});

test("calendrier : la date choisie préremplit l'écran « Programmer » ; la liste des posts porte les versions réseaux", () => {
  assert.match(readFileSync(new URL("../components/app/DirectSchedule.js", import.meta.url), "utf8"), /initialDate instanceof Date/);
  assert.match(readFileSync(new URL("../app/api/drafts/route.js", import.meta.url), "utf8"), /networkPosts: \{ select: \{ network: true, status: true \} \}/);
});

test("écran « Calendrier » : une carte par canal et par post, filtre, stats de la semaine, trois entrées", async () => {
  const pc = readFileSync(new URL("../components/app/PlanningCalendar.js", import.meta.url), "utf8");
  for (const t of ["planning-card", "planning-create-at", "planning-go-create", "planning-go-direct", "planning-go-batch", "planning-side", "planning-chan-instagram", "planning-mode-month"]) assert.ok(pc.includes(`data-testid="${t}"`) || pc.includes(`data-testid={\`${t.replace(/instagram$|month$/, "")}`), t);
  assert.match(page, /id: "calendar", label: "Calendrier"/);
  assert.match(page, /view === "calendar" \? \(/);
});
