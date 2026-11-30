import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cleanAttribution, attributionFromSearch } from "../lib/attribution.js";

test("attribution : nettoie le canal et la campagne", () => {
  assert.deepEqual(cleanAttribution({ utm_source: "LinkedIn", utm_campaign: "Lancement 2026" }), { source: "linkedin", campaign: "lancement-2026" });
  assert.deepEqual(cleanAttribution({ source: "newsletter" }), { source: "newsletter", campaign: null });
  assert.deepEqual(cleanAttribution({ ref: "ami" }), { source: "ami", campaign: null });
});

test("attribution : rien sans source, et rien de dangereux ne passe", () => {
  assert.equal(cleanAttribution(null), null);
  assert.equal(cleanAttribution("x"), null);
  assert.equal(cleanAttribution({ utm_campaign: "seule" }), null);
  assert.equal(cleanAttribution({ utm_source: "   " }), null);
  const a = cleanAttribution({ utm_source: "<script>alert(1)</script>".repeat(5) });
  assert.match(a.source, /^[a-z0-9_.\-]{1,40}$/);
});

test("attribution : lue dans l'adresse", () => {
  assert.deepEqual(attributionFromSearch("?plan=pro&utm_source=linkedin&utm_campaign=post-1"), { source: "linkedin", campaign: "post-1" });
  assert.equal(attributionFromSearch("?plan=pro"), null);
  assert.equal(attributionFromSearch(""), null);
});

test("attribution : branchée à l'inscription, à la mesure et à l'administration, sans stockage navigateur", () => {
  const read = (f) => fs.readFileSync(new URL(f, import.meta.url), "utf8");
  assert.match(read("../app/api/auth/register/route.js"), /cleanAttribution\(attribution\)/);
  assert.match(read("../app/app/page.js"), /attribution: currentAttribution\(window\.location\.search\)/);
  assert.match(read("../components/Analytics.js"), /rememberAttribution/);
  assert.match(read("../prisma/schema.prisma"), /signupSource\s+String\?/);
  assert.match(read("../app/api/admin/tech/site/route.js"), /signupSources/);
  const client = read("../lib/attributionClient.js");
  assert.doesNotMatch(client, /localStorage|sessionStorage|document\.cookie/);
});
